import * as vscode from 'vscode';
import { NoteManager } from '../NoteManager';
import { NoteTreeProvider } from '../NoteTreeProvider';
import { NoteStatus } from '../models/Note';

export async function updateNoteStatus(
    noteManager: NoteManager,
    treeProvider: NoteTreeProvider,
    noteId: string
) {
    const note = noteManager.getNote(noteId);
    if (!note) {
        vscode.window.showErrorMessage('便条不存在');
        return;
    }

    const statusMap = new Map([
        ['[ ] 正在队列中', NoteStatus.InQueue],
        ['[→] 正在完成', NoteStatus.InProgress],
        ['[✓] 已完成', NoteStatus.Completed]
    ]);

    const selected = await vscode.window.showQuickPick(
        Array.from(statusMap.keys()),
        {
            placeHolder: `当前状态: ${getStatusText(note.status)}`,
            title: `选择便条 "${note.title}" 的新状态`
        }
    );

    if (!selected) {return;}

    const newStatus = statusMap.get(selected);
    if (newStatus && newStatus !== note.status) {
        noteManager.updateNoteStatus(noteId, newStatus);
        treeProvider.refresh();
        vscode.window.showInformationMessage(
            `便条 "${note.title}" 状态已更新为 ${selected}`
        );
    }
}

function getStatusText(status: NoteStatus): string {
    switch (status) {
        case NoteStatus.Completed: return '[✓] 已完成';
        case NoteStatus.InProgress: return '[→] 正在完成';
        case NoteStatus.InQueue: return '[ ] 正在队列中';
        default: return '[?] 未知';
    }
}