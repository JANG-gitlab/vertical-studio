let announce;

export const arrival = new Promise((resolve) => {
  announce = resolve;
});
export { announce };
