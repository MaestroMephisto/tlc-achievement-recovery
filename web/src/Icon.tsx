const icons = {
    supported: "M12 2 3 7v10l9 5 9-5V7L12 2Zm-4 10 3 3 5-6",
    experimental: "M8 3h8m-6 0v7l-6 9q-.8 2 2 2h12q2.8 0 2-2l-6-9V3M7 15h10",
    unknown: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4.5 2.6C12 12.5 12 13 12 14m0 3v.2",
    local: "M12 2 3.8 5v6.2C3.8 16 7 19.8 12 22c5-2.2 8.2-6 8.2-10.8V5L12 2Zm-4 9.5 2.8 2.8 5.3-5.5",
    language: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2c5.5 5.4 5.5 14.6 0 20-5.5-5.4-5.5-14.6 0-20Z",
    book: "M12 5C8 2.8 5 3 2 4v15c3-1 6-1.2 10 1 4-2.2 7-2 10-1V4c-3-1-6-1.2-10 1Zm0 0v15",
    upload: "M12 16V3m-5 5 5-5 5 5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4",
    folder: "M3 18V5a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v2M3 19l2-9h17l-2 9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z",
    Analyze: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6M7 11v1m3-4v4m3-6v6",
    Compare: "M3 7h17l-4-4m4 14H3l4 4",
    Repair: "M21.3 6.7a6.1 6.1 0 0 1-7.9 7.1L6.6 21a2.6 2.6 0 0 1-3.6-3.6l7.2-6.8a6.1 6.1 0 0 1 7.1-7.9L13.5 6.5l4 4 3.8-3.8Z",
    lock: "M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm1 0V7a5 5 0 0 1 10 0v3m-5 4v3",
};

export default function Icon({ name }: { name: keyof typeof icons }) {
    return <svg className="icon" aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d={icons[name]} />
    </svg>;
}
