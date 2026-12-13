import React from "react";
export default function Icon({ name, size = 20, ...props }) {
  const paths = {
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    chat: (
      <path d="M21 11.5a9 9 0 0 1-9 9 10 10 0 0 1-4.25-1L3 21l1.5-4.7A9 9 0 1 1 21 11.5ZM8 10h8m-8 4h5" />
    ),
    whatsapp: (
      <>
        <path d="M21.5 11.8a9.4 9.4 0 0 1-13.9 8.3L2 21.6l1.6-5.3a9.4 9.4 0 1 1 17.9-4.5Z" />
        <path
          fill="currentColor"
          stroke="none"
          d="M8.3 6.9c.3-.3 1.2-.3 1.4.1l1 2.3c.2.5-.6 1.2-.9 1.6.8 1.6 1.9 2.7 3.6 3.3.4-.3 1.1-1.6 1.6-1.4l2.2 1.1c.5.2.1 1.7-.3 2.1-1.2 1.3-3.9.8-6.6-1.3C7.7 12.6 6 9 8.3 6.9Z"
        />
      </>
    ),
    instagram: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <path d="M17.5 6.5h.01" />
      </>
    ),
    close: <path d="m6 6 12 12M6 18 18 6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    spark: (
      <path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4Z" />
    ),
    box: <path d="m3 7 9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4M12 11v10M7.5 5l9 4" />,
    brush: (
      <>
        <path d="m14 5 5-3 3 3-10 10-3-3 5-7Z" />
        <path d="M9 13c-6-2-3 6-7 6 5 4 11 1 9-4" />
      </>
    ),
    copy: (
      <>
        <rect x="8" y="8" width="12" height="13" rx="2" />
        <path d="M16 8V3H3v13h5" />
      </>
    ),
    share: <path d="M12 16V3m-4 4 4-4 4 4M5 12v9h14v-9" />,
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    calculator: (
      <>
        <rect x="5" y="2" width="14" height="20" rx="2" />
        <path d="M8 6h8M8 11h1m6 0h1M8 15h1m6 0h1M8 19h1m6 0h1" />
      </>
    ),
    settings: (
      <>
        <path d="M3 6h18M3 12h18M3 18h18" />
        <circle cx="8" cy="6" r="2" />
        <circle cx="16" cy="12" r="2" />
        <circle cx="9" cy="18" r="2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name] || paths.spark}
    </svg>
  );
}
