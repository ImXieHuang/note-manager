import * as vscode from 'vscode';
import { NoteManager } from './NoteManager';
import { NoteTreeProvider } from './NoteTreeProvider';
import { createNote } from './commands/createNote';
import { searchNotes } from './commands/searchNotes';
import { deleteNote } from './commands/deleteNote';
import { updateNoteStatus } from './commands/updateNote';
import { cycleNoteStatus } from './commands/cycleNoteStatus';
import { addFileToNote, removeFileFromNote } from './commands/addFile';

let noteManager: NoteManager;
let treeProvider: NoteTreeProvider;

export function activate(context: vscode.ExtensionContext) {
    try {
        // 检查是否打开了工作区
        if (!vscode.workspace.workspaceFolders) {
            vscode.window.showWarningMessage('请先打开一个工作区文件夹来使用 Note Manager');
            return;
        }

        // 初始化管理器
        noteManager = new NoteManager();
        treeProvider = new NoteTreeProvider(noteManager);
        
        // 注册树形视图
        const treeView = vscode.window.createTreeView('noteManagerView', {
            treeDataProvider: treeProvider,
            showCollapseAll: true
        });
        
        // 辅助函数：从参数中提取 noteId
        function getNoteId(arg: any): string | undefined {
            if (typeof arg === 'string') {return arg;}
            if (arg && arg.noteId) {return arg.noteId;}
            if (arg && arg.id) {return arg.id;}
            return undefined;
        }
        
        // 注册命令
        const createNoteCmd = vscode.commands.registerCommand(
            'note-manager.createNote', 
            () => createNote(noteManager, treeProvider)
        );
        
        const searchNotesCmd = vscode.commands.registerCommand(
            'note-manager.searchNotes', 
            () => searchNotes(noteManager)
        );
        
        const deleteNoteCmd = vscode.commands.registerCommand(
            'note-manager.deleteNote', 
            (arg: any) => {
                const id = getNoteId(arg);
                if (!id) {
                    vscode.window.showErrorMessage('无法获取便条ID');
                    return;
                }
                deleteNote(noteManager, treeProvider, id);
            }
        );
        
        const updateStatusCmd = vscode.commands.registerCommand(
            'note-manager.updateStatus', 
            (arg: any) => {
                const id = getNoteId(arg);
                if (!id) {
                    vscode.window.showErrorMessage('无法获取便条ID');
                    return;
                }
                updateNoteStatus(noteManager, treeProvider, id);
            }
        );
        
        const cycleStatusCmd = vscode.commands.registerCommand(
            'note-manager.cycleNoteStatus',
            (arg: any) => {
                const id = getNoteId(arg);
                if (!id) {
                    vscode.window.showErrorMessage('无法获取便条ID');
                    return;
                }
                cycleNoteStatus(noteManager, treeProvider, id);
            }
        );
        
        const addFileCmd = vscode.commands.registerCommand(
            'note-manager.addFile',
            (arg: any) => {
                const id = getNoteId(arg);
                addFileToNote(noteManager, treeProvider, id);
            }
        );
        
        const removeFileCmd = vscode.commands.registerCommand(
            'note-manager.removeFile',
            (arg: any) => {
                const id = getNoteId(arg);
                if (!id) {
                    vscode.window.showErrorMessage('无法获取便条ID');
                    return;
                }
                removeFileFromNote(noteManager, treeProvider, id);
            }
        );
        
        const openNoteCmd = vscode.commands.registerCommand(
            'note-manager.openNote',
            async (arg: any) => {
                const id = getNoteId(arg);
                if (!id) {
                    vscode.window.showErrorMessage('无法获取便条ID');
                    return;
                }
                const note = noteManager.getNote(id);
                if (note) {
                    const notePath = noteManager.getNoteMarkdownPath(note);
                    const document = await vscode.workspace.openTextDocument(notePath);
                    await vscode.window.showTextDocument(document);
                }
            }
        );
        
        // 添加到订阅
        context.subscriptions.push(
            treeView,
            createNoteCmd,
            searchNotesCmd,
            deleteNoteCmd,
            updateStatusCmd,
            cycleStatusCmd,
            addFileCmd,
            removeFileCmd,
            openNoteCmd
        );
        
        vscode.window.showInformationMessage('Note Manager 已激活！');
        
    } catch (error) {
        vscode.window.showErrorMessage(`初始化失败: ${error}`);
    }
}

export function deactivate() {}