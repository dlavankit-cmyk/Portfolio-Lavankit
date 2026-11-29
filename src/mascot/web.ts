const n = (value: number) => value.toFixed(2);
export class WebRenderer {
  readonly svg: SVGSVGElement;
  private pulse: SVGGElement;
  private thread: SVGPathElement;
  private hint: SVGGElement;
  private dust: SVGGElement;
  constructor(parent: HTMLElement) {
    const template = document.createElement("template");
    template.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="mascot-web" aria-hidden="true" focusable="false"><g data-anchor="" fill="none" stroke="var(--m-web,#888)" stroke-width=".7" opacity=".6"><path d="M0 0L-12 14 M0 0L0 20 M0 0L12 14 M-8 9Q0 18 8 9 M-12 14Q0 27 12 14"/></g><path data-thread="" fill="none" stroke="var(--m-web,#888)" stroke-width="1.1" stroke-linecap="round" pathLength="1"/><g data-pulse="" fill="none" stroke="var(--m-web)" stroke-width="1.3"><path d="M-6 -2l-4 -2 M-1 -6l-1 -4 M4 -4l3 -3"/></g><g data-dust="" fill="none" stroke="var(--m-web)" stroke-linecap="round"><path d="M-8 -1q-5 -1 -7 -5 m5 5 -8 1 M8 -1q5 -3 6 -6 m-3 6 7 -2"/></g></svg>`;
    this.svg = template.content.firstElementChild as unknown as SVGSVGElement;
    this.pulse = this.svg.querySelector("[data-pulse]")!;
    this.thread = this.svg.querySelector("[data-thread]")!;
    this.hint = this.svg.querySelector("[data-anchor]")!;
    this.dust = this.svg.querySelector("[data-dust]")!;
    parent.append(this.svg);
  }
  render(
    x: number,
    y: number,
    endX: number,
    endY: number,
    progress: number,
    dustX: number,
    dustY: number,
    dust: number,
    pulse = 0,
  ) {
    this.pulse.setAttribute("transform", `translate(${n(x)} ${n(y)}) scale(${n(0.7 + pulse)})`);
    this.pulse.setAttribute("opacity", pulse > 0 ? n(1 - pulse) : "0");
    this.thread.setAttribute(
      "d",
      `M${n(x)} ${n(y)}Q${n((x + endX) / 2 + 12)} ${n((y + endY) / 2)} ${n(endX)} ${n(endY)}`,
    );
    this.thread.setAttribute("stroke-dasharray", "1");
    this.thread.setAttribute("stroke-dashoffset", n(1 - Math.max(0, Math.min(1, progress))));
    this.thread.setAttribute("opacity", n(Math.max(0, Math.min(1, progress * 3))));
    this.hint.setAttribute("transform", `translate(${n(x)} ${n(y)})`);
    this.hint.setAttribute("opacity", progress > 0 && y < 20 ? ".6" : "0");
    this.dust.setAttribute(
      "transform",
      `translate(${n(dustX)} ${n(dustY)}) scale(${n(1 + (1 - dust) * 2)})`,
    );
    this.dust.setAttribute("opacity", n(dust));
  }
  destroy() {
    this.svg.remove();
  }
}
