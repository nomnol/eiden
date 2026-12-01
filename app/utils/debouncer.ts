const debouncer = <T extends unknown[]>(
  callback: (...args: T) => void,
  timeout = 300
) => {
  let timer: ReturnType<typeof setTimeout> | null = null;

  return (...args: T): void => {
    if (timer) {
      clearTimeout(timer);
    }

    timer = setTimeout(() => {
      timer = null;
      callback(...args);
    }, timeout);
  };
};

export default debouncer;
