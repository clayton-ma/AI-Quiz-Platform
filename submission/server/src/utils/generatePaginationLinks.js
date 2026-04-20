import { URL } from "url";

/**
 * Helper function to generate pagination links for API responses.
 *
 * @param {string} originalUrl - The base URL or path of the request.
 * @param {number} currentPage - The current active page number.
 * @param {number} totalPages - The total number of pages available.
 * @param {number} limit - The number of items per page.
 * @returns {Object} An object containing first, previous, next, and last page URLs.
 */
export const generatePaginationLinks = (
  originalUrl,
  currentPage,
  totalPages,
  limit,
) => {
  // Helper function to generate a pagination URL for a given page number
  const generatePaginationUrl = (pageNum) => {
    const url = new URL(originalUrl, "http://temp.com");
    url.searchParams.set("page", pageNum);
    url.searchParams.set("limit", limit);
    return url.toString().replace("http://temp.com", "");
  };

  // Initialize pagination links with default values
  const paginationLinks = {};

  // First page link is always available
  paginationLinks.first = generatePaginationUrl(1);
  // Previous and next links are initialized as empty strings and will be conditionally set
  paginationLinks.previous = "";
  // Next page link is initialized as an empty string and will be conditionally set
  paginationLinks.next = "";
  // Last page link is always available
  paginationLinks.last = generatePaginationUrl(totalPages);

  // Set previous page link if the current page is not the first page
  if (currentPage > 1) {
    paginationLinks.previous = generatePaginationUrl(currentPage - 1);
  }

  // Set next page link if the current page is not the last page
  if (currentPage < totalPages) {
    paginationLinks.next = generatePaginationUrl(currentPage + 1);
  }

  return paginationLinks;
};
