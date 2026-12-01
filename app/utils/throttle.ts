const throttle = <T extends unknown[]>(
  callback: (...args: T) => void,
  time: number
) => {
  let isThrottled = false;

  return (...args: T): void => {
    if (isThrottled) return;
    isThrottled = true;

    setTimeout(() => {
      callback(...args);
      isThrottled = false;
    }, time);
  };
};

export default throttle;
