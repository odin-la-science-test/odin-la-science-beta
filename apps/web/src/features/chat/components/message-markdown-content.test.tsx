import { renderWithProviders } from '@/test/test-utils';

import { MessageMarkdownContent } from './message-markdown-content';

// Since #145 the backend no longer HTML-sanitizes chat content (it is plain text
// stored verbatim — AgDR-0074 is rich-text-HTML-scoped). The XSS boundary is THIS
// render layer: react-markdown (secure by default — raw HTML escaped/ignored, no
// rehype-raw) + rehype-sanitize + the URL-guarded link renderer. These tests lock
// that boundary in: malicious raw content must never produce executable markup.
describe('MessageMarkdownContent — XSS render boundary (#145)', () => {
  function renderContent(content: string) {
    return renderWithProviders(
      <MessageMarkdownContent content={content} isBlockedContent={false} />,
    );
  }

  it('does not render a <script> tag from raw content', () => {
    // "hello" is its own paragraph; the raw <script> HTML block is ignored by
    // react-markdown (no rehype-raw), so it never reaches the DOM.
    const { container } = renderContent('hello\n\n<script>alert(1)</script>');

    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toContain('hello');
  });

  it('strips an onerror handler / does not keep a dangerous <img>', () => {
    const { container } = renderContent('<img src=x onerror="alert(1)">');

    const img = container.querySelector('img');
    // rehype-sanitize drops the event handler; even if an <img> survives it
    // carries no onerror attribute.
    expect(img?.getAttribute('onerror') ?? null).toBeNull();
    expect(container.innerHTML).not.toContain('onerror');
  });

  it('neutralises a javascript: link href', () => {
    const { container } = renderContent('[click me](javascript:alert(1))');

    const anchor = container.querySelector('a');
    const href = anchor?.getAttribute('href') ?? '';
    expect(href.startsWith('javascript')).toBe(false);
  });

  it('keeps a literal ampersand intact (the #145 symptom)', () => {
    const { container } = renderContent('a & b');

    expect(container.textContent).toContain('a & b');
    expect(container.textContent).not.toContain('&amp;');
  });

  it('still renders legitimate markdown formatting', () => {
    const { container } = renderContent('**bold** and _em_');

    expect(container.querySelector('strong')?.textContent).toBe('bold');
    expect(container.querySelector('em')?.textContent).toBe('em');
  });
});
