import { PREFILTER_GUIDE } from "@/app/lib/assessment/promptCopy";

export default function PrefilterGuide() {
  const { title, summary, reasonsTitle, reasons } = PREFILTER_GUIDE;
  return (
    <div className="max-w-[600px] text-[15px] leading-7 text-text-secondary">
      <h3 className="text-lg font-semibold text-text-primary">{title}</h3>
      <p className="mt-1">{summary}</p>
      <h4 className="mt-5 text-base font-semibold text-text-primary">
        {reasonsTitle}
      </h4>
      <ul className="mt-1 ml-4 list-disc">
        {reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
    </div>
  );
}
