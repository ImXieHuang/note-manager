import * as vscode from 'vscode';
import { NoteManager } from '../NoteManager';
import { NoteStatus } from '../models/Note';

export async function searchNotes(noteManager: NoteManager) {
    const searchType = await vscode.window.showQuickPick([
        { label: '[T] 标题搜索', value: 'title' },
        { label: '[#] 标签搜索', value: 'tag' },
        { label: '[R] 正则表达式', value: 'regex' }
    ], {
        placeHolder: '选择搜索方式'
    });
    
    if (!searchType) {return;}
    
    const searchText = await vscode.window.showInputBox({
        prompt: `请输入${searchType.label}`,
        placeHolder: searchType.value === 'tag' ? '例如：前端' : '输入搜索内容'
    });
    
    if (!searchText) {return;}
    
    const results = noteManager.searchNotes(searchText, searchType.value as any);
    
    if (results.length === 0) {
        vscode.window.showInformationMessage('未找到匹配的便条');
        return;
    }
    
    const items = results.map(note => ({
        label: note.title,
        description: `${getStatusIcon(note.status)} ${note.tags.join(', ') || '无标签'}`,
        detail: `创建于: ${new Date(note.createdAt).toLocaleString()}`,
        note: note
    }));
    
    const selected = await vscode.window.showQuickPick(items, {
        placeHolder: `找到 ${results.length} 个便条，选择要打开的便条`
    });
    
    if (selected) {
        const notePath = noteManager.getNoteMarkdownPath(selected.note);
        const document = await vscode.workspace.openTextDocument(notePath);
        await vscode.window.showTextDocument(document);
    }
}

function getStatusIcon(status: NoteStatus): string {
    switch (status) {
        case NoteStatus.Completed: return '[✓]';
        case NoteStatus.InProgress: return '[→]';
        case NoteStatus.InQueue: return '[ ]';
        default: return '[?]';
    }
}