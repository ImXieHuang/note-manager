import * as vscode from 'vscode';
import * as path from 'path';
import { NoteManager } from '../NoteManager';
import { NoteTreeProvider } from '../NoteTreeProvider';

export async function addFileToNote(
    noteManager: NoteManager,
    treeProvider: NoteTreeProvider,
    noteId?: string
) {
    let targetNoteId = noteId;
    if (!targetNoteId) {
        const notes = noteManager.getAllNotes();
        if (notes.length === 0) {
            vscode.window.showWarningMessage('没有便条，请先创建便条');
            return;
        }
        
        const selected = await vscode.window.showQuickPick(
            notes.map(note => ({
                label: note.title,
                description: note.tags.join(', '),
                id: note.id
            })),
            { placeHolder: '选择要关联文件的便条' }
        );
        
        if (!selected) {
            return;
        }
        targetNoteId = selected.id;
    }
    
    const note = noteManager.getNote(targetNoteId);
    if (!note) {
        vscode.window.showErrorMessage('便条不存在');
        return;
    }
    
    const activeEditor = vscode.window.activeTextEditor;
    let filePath: string | undefined;
    
    if (activeEditor) {
        filePath = activeEditor.document.uri.fsPath;
    }
    
    if (!filePath) {
        const files = await vscode.window.showOpenDialog({
            canSelectFiles: true,
            canSelectMany: false,
            openLabel: '选择要关联的文件'
        });
        
        if (files && files.length > 0) {
            filePath = files[0].fsPath;
        } else {
            vscode.window.showInformationMessage('未选择文件');
            return;
        }
    }
    
    const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    let relativePath = filePath;
    if (workspaceRoot && filePath.startsWith(workspaceRoot)) {
        relativePath = path.relative(workspaceRoot, filePath);
    }
    
    // 检查是否是便条自身的文件
    const noteMarkdownPath = noteManager.getNoteMarkdownPath(note);
    let relativeNotePath = noteMarkdownPath;
    if (workspaceRoot && noteMarkdownPath.startsWith(workspaceRoot)) {
        relativeNotePath = path.relative(workspaceRoot, noteMarkdownPath);
    }
    
    if (relativePath === relativeNotePath) {
        vscode.window.showWarningMessage(`不能关联便条自身的文件`);
        return;
    }
    
    // 检查是否已经关联
    if (note.files.includes(relativePath)) {
        vscode.window.showWarningMessage(`文件 "${relativePath}" 已经关联到便条 "${note.title}"`);
        return;
    }
    
    // 添加关联
    noteManager.addFile(targetNoteId, relativePath);
    treeProvider.refresh();
    
    vscode.window.showInformationMessage(
        `已关联文件 "${relativePath}" 到便条 "${note.title}"`
    );
}

export async function removeFileFromNote(
    noteManager: NoteManager,
    treeProvider: NoteTreeProvider,
    noteId: string
) {
    const note = noteManager.getNote(noteId);
    if (!note) {
        vscode.window.showErrorMessage('便条不存在');
        return;
    }
    
    if (note.files.length === 0) {
        vscode.window.showInformationMessage('该便条没有关联的文件');
        return;
    }
    
    // 让用户选择要移除的文件
    const selected = await vscode.window.showQuickPick(
        note.files.map(file => ({
            label: path.basename(file),
            description: file,
            file: file
        })),
        { 
            placeHolder: '选择要移除的关联文件',
            title: `从便条 "${note.title}" 移除关联文件`
        }
    );
    
    if (!selected) {
        return;
    }
    
    // 确认移除
    const confirm = await vscode.window.showWarningMessage(
        `确定要从便条 "${note.title}" 移除文件 "${selected.label}" 吗？`,
        { modal: true },
        '确认移除',
        '取消'
    );
    
    if (confirm !== '确认移除') {
        return;
    }
    
    noteManager.removeFile(noteId, selected.file);
    treeProvider.refresh();
    
    vscode.window.showInformationMessage(`已移除关联文件 "${selected.label}"`);
}