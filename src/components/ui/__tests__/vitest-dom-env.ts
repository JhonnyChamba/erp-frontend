import { installDomShim } from './dom-shim'

export default {
  name: 'mini-dom',
  viteEnvironment: 'client',
  setup() {
    installDomShim()
    return {
      teardown() {},
    }
  },
}
