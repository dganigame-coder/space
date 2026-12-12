```javascript
export const Renderer = {
    render: (entity) => {
        switch(entity.type) {
            case 'star':
                return { material: 'standard_star', luminosity: 1.0 };
            case 'planet':
                return { material: 'standard_planet', luminosity: 0.2 };
            case 'black_hole':
                return { material: 'event_horizon', luminosity: 0.0 };
            case 'pulsar':
                return { material: 'rotating_beam', luminosity: 1.5 };
            case 'quasar':
                return { material: 'accretion_disk', luminosity: 5.0 };
            default:
                return { material: 'default', luminosity: 0.1 };
        }
    }
};
```
