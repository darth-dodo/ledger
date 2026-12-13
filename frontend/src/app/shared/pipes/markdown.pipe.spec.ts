import { TestBed } from '@angular/core/testing';
import { MarkdownPipe } from './markdown.pipe';

describe('MarkdownPipe', () => {
  let pipe: MarkdownPipe;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    // Create the pipe within an injection context so inject(DomSanitizer) works
    pipe = TestBed.runInInjectionContext(() => new MarkdownPipe());
  });

  it('should transform **bold** to <strong> tags', () => {
    const result = pipe.transform('**bold text**');
    const html = result.toString();
    expect(html).toContain('<strong>');
    expect(html).toContain('bold text');
  });

  it('should transform markdown lists', () => {
    const input = '- item one\n- item two\n- item three';
    const result = pipe.transform(input);
    const html = result.toString();
    expect(html).toContain('<ul>');
    expect(html).toContain('<li>');
    expect(html).toContain('item one');
    expect(html).toContain('item two');
  });

  it('should return empty string for empty input', () => {
    expect(pipe.transform('')).toBe('');
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });

  it('should strip event handlers and scripts from untrusted HTML', () => {
    const html = pipe.transform('hi <img src="x" onerror="alert(1)"><script>alert(2)</script>');
    expect(html).not.toContain('onerror');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('alert(2)');
  });

  it('should neutralize javascript: links', () => {
    const html = pipe.transform('[click](javascript:alert(1))');
    expect(html).not.toContain('href="javascript:');
  });

  it('should handle inline code', () => {
    const result = pipe.transform('use `console.log()`');
    const html = result.toString();
    expect(html).toContain('<code>');
    expect(html).toContain('console.log()');
  });
});
