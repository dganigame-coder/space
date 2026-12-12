```javascript
/**
 * AIRouter: Handles dynamic entity routing for the space engine.
 */
class AIRouter {
  constructor() {
    this.registry = new Map();
  }

  registerEntity(type, handler) {
    this.registry.set(type, handler);
  }

  route(entityType, data) {
    const handler = this.registry.get(entityType);
    if (!handler) {
      console.warn(`No handler registered for: ${entityType}. Falling back to default.`);
      return this.handleDefault(data);
    }
    return handler(data);
  }

  handleDefault(data) {
    return { status: 'void', timestamp: Date.now() };
  }
}

export default new AIRouter();
```
