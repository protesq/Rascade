import { App } from './core/App.js';
import { ValidateNode } from './nodes/ValidateNode.js';
import { TransformNode } from './nodes/TransformNode.js';
import { HandlerNode } from './nodes/HandlerNode.js';
import { PluginManager } from './plugins/PluginManager.js';

const validate  = (schema) => ValidateNode.create(schema).toFunction();
const handler   = (fn)     => HandlerNode.create(fn).toFunction();
const transform = (fn)     => TransformNode.create(fn).toFunction();

export { App, PluginManager, validate, handler, transform };
