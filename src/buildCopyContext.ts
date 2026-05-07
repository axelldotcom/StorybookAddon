export interface CopyContextInput {
  storyId: string;
  fileName: string;
  selectedTag: string;
  originalClasses: string;
  editedClasses: string;
  args: Record<string, unknown>;
}

export function buildCopyContext({
  storyId,
  fileName,
  selectedTag,
  originalClasses,
  editedClasses,
  args,
}: CopyContextInput): string {
  const orig = originalClasses.trim().split(/\s+/).filter(Boolean);
  const edited = editedClasses.trim().split(/\s+/).filter(Boolean);
  const added = edited.filter(c => !orig.includes(c));
  const removed = orig.filter(c => !edited.includes(c));

  const diffLines = [
    ...removed.map(c => `- removed: ${c}`),
    ...added.map(c => `+ added:   ${c}`),
  ];

  const argEntries = Object.entries(args).filter(([k]) => !k.startsWith('on'));
  const propagationHints = argEntries.length > 0
    ? [
        '',
        'Cross-axis propagation hints (for AI agent):',
        ...argEntries.map(([axis, value]) =>
          `- If this change is ${axis}-related, apply to all stories where ${axis}=${JSON.stringify(value)} regardless of other variant values.`
        ),
        '- If the change spans multiple axes (e.g. base styling), apply to the CVA base classes, not a specific variant bucket.',
      ]
    : [];

  return [
    `Story ID:     ${storyId}`,
    `Story file:   ${fileName}`,
    `Element:      <${selectedTag}>`,
    `Variant args: ${JSON.stringify(args)}`,
    ``,
    `Original classes:`,
    originalClasses || '(none)',
    ``,
    `Updated classes:`,
    editedClasses || '(none)',
    ``,
    `Changes:`,
    diffLines.length > 0 ? diffLines.join('\n') : '(no changes)',
    ...propagationHints,
  ].join('\n');
}
