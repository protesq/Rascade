export class PluginManager {
    constructor(app){
        this.app = app;
        this.plugins = new Map();
    }

    register(plugin, options = {}){
        const name = plugin.pluginName;

        if (!name) {
            throw new Error(`[Rascade] Plugin must have a pluginName or name property`);
        }
        if (this.plugins.has(name)) {
            throw new Error(`[Rascade] Plugin "${name}" is already registered`);
        }

        if (typeof plugin === 'function') {
            plugin(this.app, options);
        } else if (typeof plugin?.install === 'function') {
            plugin.install(this.app, options);
        } else {
            throw new Error(`[Rascade] Plugin must be a function or object with install(), got ${typeof plugin}`);
        }

        this.plugins.set(name, plugin);
        return this;
    }

    has(name){
        return this.plugins.has(name);
    }

    get(name){
        return this.plugins.get(name);
    }

    getAll(){
        return [...this.plugins.values()];
    }

    remove(name){
        if (!this.plugins.has(name)) {
            throw new Error(`[Rascade] Plugin "${name}" is not registered`);
        }
        this.plugins.delete(name);
        return this;
    }
}
