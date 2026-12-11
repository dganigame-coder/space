export class BaseEntity {
    constructor(name) { this.name = name; this.children = []; }
    add(child) { this.children.push(child); }
    update(dt) { this.children.forEach(c => c.update(dt)); }
    render(renderer) { this.children.forEach(c => c.render(renderer)); }
}
