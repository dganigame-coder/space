```javascript
import { Engine } from '../navisoftspace-v2/engine.js';

export function testLifecycleOrdering() {
    const engine = new Engine();
    let executionOrder = [];

    engine.registerUpdate('render', () => executionOrder.push('render'), 0);
    engine.registerUpdate('camera', () => executionOrder.push('camera'), 10);

    engine.render();

    if (executionOrder[0] === 'camera' && executionOrder[1] === 'render') {
        console.log("Lifecycle Test Passed: Priority ordering functional.");
    } else {
        throw new Error("Lifecycle Test Failed: Incorrect execution order.");
    }
}
```
