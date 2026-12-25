const options = [
  { key: "A", text: "8 seconds" },
  { key: "B", text: "10 seconds" },
  { key: "C", text: "12 seconds" },
  { key: "D", text: "15 seconds" },
];
const answer = "B";

export function SampleQuestion() {
  return (
    <figure className="border border-rose bg-white p-5 sm:p-7">
      <p>A train 150 m long is running at 54 km/h. How long will it take to pass a pole?</p>
      <p lang="hi" className="mt-3">
        150 मीटर लंबी रेलगाड़ी 54 किमी/घंटा की चाल से चल रही है। वह एक खंभे को कितने समय में पार
        करेगी?
      </p>
      <ol className="mt-6 grid grid-cols-2 gap-3">
        {options.map((option) => (
          <li key={option.key} className="flex items-center gap-3">
            <span
              className={`grid size-[1.9rem] flex-none place-items-center rounded-full border-[1.5px] pt-[0.2em] text-[0.95rem] leading-none ${
                option.key === answer ? "border-pen bg-pen text-white" : "border-rose text-rose"
              }`}
            >
              {option.key}
            </span>
            {option.text}
          </li>
        ))}
      </ol>
      <figcaption className="mt-6 border-t border-rose pt-4 text-base text-soft">
        Sample question. 54 km/h is 15 m/s, and 150 ÷ 15 = 10 seconds.
      </figcaption>
    </figure>
  );
}
