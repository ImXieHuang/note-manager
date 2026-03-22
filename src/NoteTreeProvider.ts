import * as vscode from 'vscode';
import * as path from 'path';
import { NoteManager } from './NoteManager';
import { Note, NoteStatus } from './models/Note';

export class NoteTreeItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly noteId: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly itemType: 'note' | 'status' | 'tags' | 'files' | 'file' = 'note',
        public readonly filePath?: string
    ) {
        super(label, collapsibleState);
        this.tooltip = `${this.label}`;
        
        if (itemType === 'note') {
            this.command = {
                command: 'note-manager.openNote',
                title: '打开便条',
                arguments: [this.noteId]
            };
            this.contextValue = 'note';
        } else if (itemType === 'file' && filePath) {
            this.contextValue = 'file';
            // 使用 VS Code 的 open 命令打开文件
            this.command = {
                command: 'vscode.open',
                title: '打开文件',
                arguments: [vscode.Uri.file(filePath)]
            };
            // 设置图标为文件图标
            this.iconPath = vscode.ThemeIcon.File;
        }
    }
}

export class NoteTreeProvider implements vscode.TreeDataProvider<NoteTreeItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<NoteTreeItem | undefined>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;
    private workspaceRoot: string | undefined;

    constructor(private noteManager: NoteManager) {
        this.workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    }

    refresh(): void {
        this._onDidChangeTreeData.fire(undefined);
    }

    getTreeItem(element: NoteTreeItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: NoteTreeItem): Promise<NoteTreeItem[]> {
        if (element) {
            const note = this.noteManager.getNote(element.noteId);
            if (!note) {
                return [];
            }
            
            if (element.itemType === 'note') {
                return [
                    new NoteTreeItem(
                        `状态: ${this.getStatusText(note.status)}`,
                        note.id,
                        vscode.TreeItemCollapsibleState.None,
                        'status'
                    ),
                    new NoteTreeItem(
                        `标签: ${note.tags.join(', ') || '无'}`,
                        note.id,
                        vscode.TreeItemCollapsibleState.None,
                        'tags'
                    ),
                    new NoteTreeItem(
                        `[F] 关联文件 (${note.files.length}个)`,
                        note.id,
                        note.files.length > 0 ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None,
                        'files'
                    )
                ];
            }
            
            if (element.itemType === 'files') {
                const note = this.noteManager.getNote(element.noteId);
                if (note && note.files.length > 0) {
                    return note.files.map(file => {
                        // 获取完整的文件路径
                        let fullPath = file;
                        if (this.workspaceRoot && !path.isAbsolute(file)) {
                            fullPath = path.join(this.workspaceRoot, file);
                        }
                        // 获取文件名用于显示
                        const fileName = path.basename(file);
                        return new NoteTreeItem(
                            fileName,  // 显示文件名，不带前缀
                            element.noteId,
                            vscode.TreeItemCollapsibleState.None,
                            'file',
                            fullPath  // 存储完整路径用于打开
                        );
                    });
                }
                return [new NoteTreeItem(
                    '(无关联文件)',
                    element.noteId,
                    vscode.TreeItemCollapsibleState.None,
                    'file'
                )];
            }
            
            return [];
        } else {
            const notes = this.noteManager.getAllNotes();
            return notes.map(note => {
                const item = new NoteTreeItem(
                    `${this.getStatusIcon(note.status)} ${note.title}`,
                    note.id,
                    vscode.TreeItemCollapsibleState.Collapsed,
                    'note'
                );
                item.description = note.tags.slice(0, 3).join(', ');
                item.iconPath = new vscode.ThemeIcon(this.getIconTheme(note.status));
                return item;
            });
        }
    }

    private getStatusText(status: NoteStatus): string {
        switch (status) {
            case NoteStatus.Completed: return '[✓] 已完成';
            case NoteStatus.InProgress: return '[→] 正在完成';
            case NoteStatus.InQueue: return '[ ] 正在队列中';
            default: return '[?] 未知';
        }
    }

    private getStatusIcon(status: NoteStatus): string {
        switch (status) {
            case NoteStatus.Completed: return '[✓]';
            case NoteStatus.InProgress: return '[→]';
            case NoteStatus.InQueue: return '[ ]';
            default: return '[?]';
        }
    }

    private getIconTheme(status: NoteStatus): string {
        switch (status) {
            case NoteStatus.Completed: return 'check';
            case NoteStatus.InProgress: return 'sync';
            case NoteStatus.InQueue: return 'clock';
            default: return 'note';
        }
    }
}