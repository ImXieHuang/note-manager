import * as vscode from 'vscode';
import { NoteManager } from '../NoteManager';
import { NoteTreeProvider } from '../NoteTreeProvider';

export async function createNote(
    noteManager: NoteManager,
    treeProvider: NoteTreeProvider
) {
    // 获取便条标题
    const title = await vscode.window.showInputBox({
        prompt: '请输入便条标题',
        placeHolder: '例如：实现登录功能',
        validateInput: (value) => {
            if (!value || value.trim() === '') {
                return '标题不能为空';
            }
            return null;
        }
    });
    
    if (!title) {return;}
    
    // 获取标签（可选）
    const tagsInput = await vscode.window.showInputBox({
        prompt: '请输入标签（用逗号分隔）',
        placeHolder: '例如：前端, 待办, 重要',
        value: ''
    });
    
    const tags = tagsInput ? tagsInput.split(',').map(t => t.trim()).filter(t => t) : [];
    
    // 创建便条
    try {
        const note = await noteManager.createNote(title, tags);
        
        // 刷新树形视图
        treeProvider.refresh();
        
        // 显示成功消息
        const openNote = await vscode.window.showInformationMessage(
            `便条 "${title}" 创建成功！`,
            '打开便条'
        );
        
        if (openNote === '打开便条') {
            const notePath = noteManager.getNoteMarkdownPath(note);
            const document = await vscode.workspace.openTextDocument(notePath);
            await vscode.window.showTextDocument(document);
        }
    } catch (error) {
        vscode.window.showErrorMessage(`创建便条失败: ${error}`);
    }
}