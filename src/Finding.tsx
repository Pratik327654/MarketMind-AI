import Markdown from "react-markdown";
import gfm from "remark-gfm";
export default function Finding({ answer }: { answer: string }) {
  return (
    <Markdown
      remarkPlugins={[gfm]}
      skipHtml
      components={{
        img: () => null,
        a: ({ children }) => <span>{children}</span>,
      }}
    >
      {answer}
    </Markdown>
  );
}
