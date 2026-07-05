import { Pagination as MantinePagination } from "@mantine/core";

export default function Pagination({ paginationLinks, page, setPage }) {
  return (
    <MantinePagination
      value={page}
      onChange={(newPage) => {
        setPage(newPage);
      }}
      total={
        paginationLinks.last
          ? parseInt(paginationLinks.last.match(/page=(\d+)/)[1], 10)
          : 1
      }
      radius="xl"
      h="xl"
    />
  );
}
