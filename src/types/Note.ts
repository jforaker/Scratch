export interface Note {
  id: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  // Set only when the user explicitly puts the scratch on the Shelf.
  shelvedAt?: number | null;
  // Set when the scratch is moved to Trash. The markdown file stays on disk
  // until it is deleted permanently.
  trashedAt?: number | null;
}
