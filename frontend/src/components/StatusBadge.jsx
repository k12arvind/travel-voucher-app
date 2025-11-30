const STATUS_STYLES = {
  NEW: "bg-blue-100 text-blue-800",
  ASSIGNED_TO_AGENT: "bg-purple-100 text-purple-800",
  OPTIONS_SUBMITTED: "bg-yellow-100 text-yellow-800",
  OPTION_SELECTED: "bg-teal-100 text-teal-800",
  TICKET_ISSUED: "bg-green-100 text-green-800",
  CANCELLED_REQUEST: "bg-gray-100 text-gray-800",
  CANCELLED_TICKET: "bg-red-100 text-red-800",
};

export function StatusBadge({ status }) {
  const cls = STATUS_STYLES[status] || "bg-gray-100 text-gray-800";
  return (
    <span className={`px-2 py-1 text-xs rounded-full font-medium ${cls}`}>
      {status?.replace(/_/g, " ")}
    </span>
  );
}
