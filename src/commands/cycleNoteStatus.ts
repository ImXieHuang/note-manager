import * as vscode from 'vscode';
import { NoteManager } from '../NoteManager';
import { NoteTreeProvider } from '../NoteTreeProvider';
import { NoteStatus } from '../models/Note';

export async function cycleNoteStatus(
    noteManager: NoteManager,
    treeProvider: NoteTreeProvider,
    noteId: string
) {
    const note = noteManager.getNote(noteId);
    if (!note) {
        vscode.window.showErrorMessage('便条不存在');
        return;
    }

    const statusCycle = {
        [NoteStatus.InQueue]: NoteStatus.InProgress,
        [NoteStatus.InProgress]: NoteStatus.Completed,
        [NoteStatus.Completed]: NoteStatus.InQueue
    };

    const newStatus = statusCycle[note.status];
    noteManager.updateNoteStatus(noteId, newStatus);
    treeProvider.refresh();
    
    const statusText = {
        [NoteStatus.InQueue]: '[ ] 正在队列中',
        [NoteStatus.InProgress]: '[→] 正在完成',
        [NoteStatus.Completed]: '[✓] 已完成'
    };
    
    vscode.window.showInformationMessage(
        `便条 "${note.title}" 状态已更新为 ${statusText[newStatus]}`
    );
}