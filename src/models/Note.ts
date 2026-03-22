export enum NoteStatus {
    InQueue = 'in-queue',
    InProgress = 'in-progress',
    Completed = 'completed'
}

export interface Note {
    id: string;
    title: string;
    status: NoteStatus;
    tags: string[];
    files: string[];
    mdFilePath: string;
    createdAt: number;
    updatedAt: number;
}