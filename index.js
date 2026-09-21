/**
 * @format
 */

// Safety patch for Hermes engine "TypeError: Error.stack getter called with an invalid receiver"
(function () {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(Error.prototype, 'stack');
    if (descriptor && typeof descriptor.get === 'function') {
      const originalGetter = descriptor.get;
      Object.defineProperty(Error.prototype, 'stack', {
        get() {
          try {
            return originalGetter.call(this);
          } catch (err) {
            return this?.message ? `${this.name || 'Error'}: ${this.message}` : String(this);
          }
        },
        set(v) {
          if (descriptor.set) {
            descriptor.set.call(this, v);
          } else {
            Object.defineProperty(this, 'stack', {
              value: v,
              writable: true,
              configurable: true,
              enumerable: true,
            });
          }
        },
        configurable: true,
        enumerable: false,
      });
    }
  } catch (e) {
    // Ignore error guard setup
  }
})();

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
