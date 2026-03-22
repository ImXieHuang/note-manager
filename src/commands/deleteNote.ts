import * as vscode from 'vscode';
import { NoteManager } from '../NoteManager';
import { NoteTreeProvider } from '../NoteTreeProvider';

export async function deleteNote(
    noteManager: NoteManager,
    treeProvider: NoteTreeProvider,
    noteId: string
) {
    const note = noteManager.getNote(noteId);
    if (!note) {
        vscode.window.showErrorMessage('便条不存在');
        return;
    }

    // 确认删除
    const confirm = await vscode.window.showWarningMessage(
        `确定要删除便条 "${note.title}" 吗？`,
        { modal: true },
        '确认删除',
        '取消'
    );

    if (confirm !== '确认删除') {
        return;
    }

    try {
        noteManager.deleteNote(noteId);
        treeProvider.refresh();
        vscode.window.showInformationMessage(`便条 "${note.title}" 已删除`);
    } catch (error) {
        vscode.window.showErrorMessage(`删除失败: ${error}`);
    }
}