// A server that answers when the test says so.
export function createServer() {
  let settle;
  return {
    receive: () =>
      new Promise((resolve, reject) => {
        settle = { resolve, reject };
      }),
    answer: () => settle.resolve(),
    fail: () => settle.reject(new Error("offline")),
  };
}
