import { Oswald } from "next/font/google";

// The original Accunet wordmark is a tall, condensed sans set in light sky blue.
const oswald = Oswald({ subsets: ["latin"], weight: ["400", "500"], display: "swap" });

export default function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const text = size === "lg" ? "text-4xl" : size === "sm" ? "text-[1.6rem]" : "text-[1.85rem] sm:text-[2.1rem]";
  return (
    <span
      className={`${oswald.className} ${text} inline-block leading-none tracking-[-0.01em] whitespace-nowrap`}
      style={{
        backgroundImage: "linear-gradient(180deg, #b9e0ff 0%, #7cc2ff 55%, #5aaef5 100%)",
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        color: "transparent",
      }}
    >
      Accunet <span className="font-medium">Inc.</span>
    </span>
  );
}
