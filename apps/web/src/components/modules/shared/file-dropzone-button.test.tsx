import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/format', () => ({
  formatFileSize: (bytes: number) => `${bytes} B`,
}));

import { FileDropzoneButton } from './file-dropzone-button';

function makeFile(name: string, size: number) {
  const file = new File(['x'], name, { type: 'application/pdf' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

describe('FileDropzoneButton', () => {
  it('shows the empty-state labels when no file is selected', () => {
    const inputRef = createRef<HTMLInputElement>();
    render(
      <FileDropzoneButton
        inputRef={inputRef}
        selectedFile={null}
        onFileChange={vi.fn()}
        dropzoneLabel="Drop a file"
        hintLabel="Max 50 MB"
      />,
    );

    expect(screen.getByText('Drop a file')).toBeInTheDocument();
    expect(screen.getByText('Max 50 MB')).toBeInTheDocument();
  });

  it('shows the selected file name and formatted size when a file is selected', () => {
    const inputRef = createRef<HTMLInputElement>();
    render(
      <FileDropzoneButton
        inputRef={inputRef}
        selectedFile={makeFile('report.pdf', 2048)}
        onFileChange={vi.fn()}
        dropzoneLabel="Drop a file"
        hintLabel="Max 50 MB"
      />,
    );

    expect(screen.getByText('report.pdf')).toBeInTheDocument();
    expect(screen.getByText('2048 B')).toBeInTheDocument();
    expect(screen.queryByText('Drop a file')).not.toBeInTheDocument();
  });

  it('forwards the accept filter and fires onFileChange', () => {
    const inputRef = createRef<HTMLInputElement>();
    const onFileChange = vi.fn();
    const { container } = render(
      <FileDropzoneButton
        inputRef={inputRef}
        selectedFile={null}
        onFileChange={onFileChange}
        dropzoneLabel="Drop a file"
        hintLabel="Max 50 MB"
        accept="application/pdf"
      />,
    );

    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    expect(input).toHaveAttribute('accept', 'application/pdf');

    fireEvent.change(input);
    expect(onFileChange).toHaveBeenCalledTimes(1);
  });
});
