const stack = {}

const ERROR = {
	RECURSION: "Recursive failure : Circular reference for dependency ",
	REGISTRATION: "Already registered.",
	FUNCTION: "Must pass function to invoke.",
	SERVICE: "Service does not exist."
}

export class JsInject {
	
	public container: {[name: string]: () => any};
	
	constructor() {
		this.container = {};
		this.container["$$jsInject"] = () => this;	
	}
	
	get(name: string): any {
		const wrapper = this.container[name];
		if (wrapper) {
			return wrapper();
		}
		throw ERROR.SERVICE;
	}
	
	invoke(fn: Function, deps: string[], instance: any, name: string): any {
        if (stack[name]) {
            throw ERROR.RECURSION + name + " : " + JSON.stringify(Object.keys(stack));
        }
        
        stack[name] = instance;
		const args = deps.map(dependency => this.get(dependency));
        delete stack[name];

		return fn.apply(instance, args);			
	}

	register(name: string, annotatedArray: any[]) {
		if (this.container[name]) {
			throw ERROR.REGISTRATION;
		}
		if (typeof annotatedArray[annotatedArray.length - 1] !== 'function') {
			throw ERROR.FUNCTION;
		}
		this.container[name] = () => {
			var Template: any = function () {},
				fn: Function = <Function>annotatedArray[annotatedArray.length - 1],
				deps: string[] = annotatedArray.length === 1 ? (annotatedArray[0].$$deps || []) :
					annotatedArray.slice(0, annotatedArray.length - 1);
			Template.prototype = fn.prototype;
			const instance: any = new Template();
			const injected: any = this.invoke(fn, deps, instance, name);
			const result: any = injected || instance; 
			this.container[name] = () => result;
			return result;
		}
	}
}
