"use client";

import Pagination from "@repo/smoothui/components/pagination";
import { useState } from "react";

export default function PaginationDemo() {
  const [page, setPage] = useState(4);
  return <Pagination onPageChange={setPage} page={page} totalPages={12} />;
}
