"use client";

import ErrorView from "../components/ErrorView";

export default function VendorError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorView error={error} retry={retry} home="/vendor" compact />;
}
