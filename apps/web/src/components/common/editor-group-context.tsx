import { createContext, type ReactNode, useContext } from 'react';

// ═══════════════════════════════════════════════════════════════════════════
// EDITOR GROUP CONTEXT
//
// Tells a module which editor group it's rendered in ('main' or 'split').
// The SplitEditorPane wraps its children with groupId='split'.
// The main content area uses the default 'main'.
// useModuleShell reads this to register filters/detail in the right group.
// ═══════════════════════════════════════════════════════════════════════════

const EditorGroupContext = createContext<string>('main');

export function EditorGroupProvider({
  groupId,
  children,
}: Readonly<{
  groupId: string;
  children: ReactNode;
}>) {
  return <EditorGroupContext.Provider value={groupId}>{children}</EditorGroupContext.Provider>;
}

export function useEditorGroupId(): string {
  return useContext(EditorGroupContext);
}
