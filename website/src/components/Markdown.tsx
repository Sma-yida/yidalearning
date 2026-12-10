import { sitePath } from '../lib/site-path';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function imageUrl(src: string) {
  return sitePath(src.replace(/^\.\.\/website\/public\/images\//, '/images/'));
}

export default function Markdown({ text, className = '' }: { text: string; className?: string }) {
  return (
    <div className={'prose ' + className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          img: ({ node: _node, src, alt, ...props }) => (
            <img {...props} src={typeof src === 'string' ? imageUrl(src) : src} alt={alt} loading="lazy" />
          ),
          p: ({ node, children, ...props }) => {
            const child = node?.children.length === 1 ? node.children[0] : undefined;
            if (child?.type === 'element' && child.tagName === 'img' && typeof child.properties.src === 'string') {
              const url = imageUrl(child.properties.src);
              if (url.startsWith(sitePath('/images/'))) {
                return <p {...props}><a className="figure-link" href={url} target="_blank" rel="noopener noreferrer"
                  aria-label={`查看原图（新标签页） ${child.properties.alt || ''}`}>{children}</a></p>;
              }
            }
            return <p {...props}>{children}</p>;
          },
          a: ({ node: _node, href, children, ...props }) => {
            const external = Boolean(href && /^https?:\/\//i.test(href));
            return <a {...props} href={href && sitePath(href)} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>{children}</a>;
          },
          table: ({ node: _node, children, ...props }) => (
            <div className="table-scroll" tabIndex={0} role="region" aria-label="表格，可横向滚动">
              <table {...props}>{children}</table>
            </div>
          ),
        }}
      >{text}</ReactMarkdown>
    </div>
  );
}
