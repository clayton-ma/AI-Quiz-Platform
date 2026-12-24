import { createElement, Fragment, memo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

// Inline math may contain an escaped dollar (\$ for money), which must not end it.
const MATH = /(\$\$[\s\S]+?\$\$|\$(?:\\[\s\S]|[^$\\])+?\$)/g;

function renderMath(src, display) {
  return katex.renderToString(src, { displayMode: display, throwOnError: false, strict: "ignore" });
}

/** Plain-text segment: **bold** and line breaks. React escapes everything else. */
function TextRun({ text }) {
  const lines = text.split("\n");
  return lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line.split(/(\*\*[^*]+\*\*)/g).map((seg, j) =>
        seg.startsWith("**") && seg.endsWith("**") && seg.length > 4 ? (
          <strong key={j}>{seg.slice(2, -2)}</strong>
        ) : (
          <Fragment key={j}>{seg}</Fragment>
        ),
      )}
    </Fragment>
  ));
}

/**
 * Renders text containing inline $...$ and display $$...$$ LaTeX (KaTeX).
 * @param {{ text: string, component?: string }} props
 */
function MathText({ text, component = "span", ...rest }) {
  if (!text) return null;
  const pieces = String(text).split(MATH);
  return createElement(
    component,
    rest,
    pieces.map((p, i) => {
        if (p.startsWith("$$") && p.endsWith("$$") && p.length > 4)
          return <span key={i} dangerouslySetInnerHTML={{ __html: renderMath(p.slice(2, -2), true) }} />;
        if (p.startsWith("$") && p.endsWith("$") && p.length > 2)
          return <span key={i} dangerouslySetInnerHTML={{ __html: renderMath(p.slice(1, -1), false) }} />;
        return <TextRun key={i} text={p} />;
    }),
  );
}

export default memo(MathText);
