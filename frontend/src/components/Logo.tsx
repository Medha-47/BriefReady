export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-left">
      <img src="/logo.png" alt="" className="h-12 w-auto" />
      <span className="flex flex-col">
        <span className="font-display text-xl font-bold leading-tight tracking-tight text-white">
          Brief<span className="text-[#1DB884]">Ready</span>
        </span>
        <span className="text-[9px] font-medium uppercase tracking-wider text-gray-400">No quote, no ‘Confirmed.’</span>
      </span>
    </span>
  );
}
