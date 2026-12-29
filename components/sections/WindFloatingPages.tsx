/** Still colour behind the homepage. It used to move, which kept the processor busy for as long as the page was open. */
export function WindFloatingPages() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full overflow-hidden select-none"
      style={{
        backgroundImage: [
          'radial-gradient(420px circle at 8% 90px, rgb(99 102 241 / 0.16), transparent)',
          'radial-gradient(400px circle at 96% 200px, rgb(168 85 247 / 0.15), transparent)',
          'radial-gradient(480px circle at 30% 48%, rgb(6 182 212 / 0.10), transparent)',
          'radial-gradient(440px circle at 78% 76%, rgb(244 63 94 / 0.09), transparent)',
        ].join(','),
      }}
    >
      <div className="absolute inset-0 [background-image:radial-gradient(#94a3b8_1px,transparent_1px)] dark:[background-image:radial-gradient(#334155_1px,transparent_1px)] [background-size:32px_32px] opacity-20 dark:opacity-25" />
    </div>
  );
}
