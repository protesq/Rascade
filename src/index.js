import { App } from './core/App.js';
import { ValidateNode } from './nodes/ValidateNode.js';
import { TransformNode } from './nodes/TransformNode.js';
import { HandlerNode } from './nodes/HandlerNode.js';
import {RateLimitNode} from './nodes/RateLimitNode.js';
import {TokenNode, createToken} from './nodes/TokenNode.js';

const validate  = (schema)  => ValidateNode.create(schema).toFunction();
const handler   = (fn)      => HandlerNode.create(fn).toFunction();
const transform = (fn)      => TransformNode.create(fn).toFunction();
const rateLimit = (options) => RateLimitNode.create(options).toFunction();
const jwt       = (options) => TokenNode.create(options).toFunction();

export { App, validate, handler, transform, rateLimit, jwt, createToken };

