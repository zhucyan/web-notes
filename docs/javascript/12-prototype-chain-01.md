# 原型与原型链

### 1.理解实例, 构造函数与原型对象
在Javascript中，只要创建了一个新函数，就会根据一组特定的规则为该函数创建一个prototype属性，这个属性指向函数的原型对象。

例如:

```javascript
function Person(name,age) {
	this.name = name;
  this.age = age;
  this.sayName = function () {
  	console.log('my name is' + name);
  }
}
let p1 = new Person('tom', 18);

```

我们在这段代码创建了一个Person函数，<font style="color:#333333;">函数的prototype指向了一个对象，这个对象就是p1的原型对象。</font>

第8行代码，我们通过new关键字创建了p1对象，此时p1对象就是该原型的实例对象。Person就是我们的构造函数。

ps: 构造函数与其他函数的唯一区别，就在于调用它们的方式不同。任何函数，只要通过new 操作符来调用，那它就可以作为构造函数，如果不通过new 操作符来调用，那它跟普通函数也不会有什么两样。一般约定构造函数首字母大写。

![](./assets/12-01.png)

总结： 所有的函数都有一个prototype属性指向该函数的原型对象; 通过new关键字生成的对象是该原型的实例

### 2.认识prototype，constructor,  _proto_属性

#### 2.1 prototype: 
#### <font style="color:#333333;">  每个函数都有一个prototype属性，这个属性指向函数的原型对象</font>
#### 2.2 constructor: 
<font style="color:#333333;">每个原型都有一个constructor属性，指向该关联的构造函数。</font>

```javascript
function Person() {

}
console.log(Person===Person.prototype.constructor)  //true
```

####  2.3 _proto_
<font style="color:#333333;">  每个对象(除null外)都会有的属性，叫做__proto__，这个属性会指向该对象的原型。</font>

```javascript
function Person() {

}
var person = new Person();
console.log(person.__proto__ === Person.prototype); // true

console.log(person.constructor === Person); // true

```

<font style="color:#333333;">补充说明: 第十行代码，当获取 person.constructor 时，其实 person 中并没有 constructor 属性,当不能读取到constructor 属性时，会从 person 的原型也就是 Person.prototype 中读取，正好原型中有该属性，所以：</font>

![](./assets//12-02.png)

事实上，前面例子中展示的原型链还少一环。我们知道，所有引用类型默认都继承了Object，而

这个继承也是通过原型链实现的。大家要记住，所有函数的默认原型都是Object 的实例，因此默认原

型都会包含一个内部指针，指向Object.prototype。这也正是所有自定义类型都会继承toString()、

valueOf()等默认方法的根本原因。所以，我们说上面例子展示的原型链中还应该包括另外一个继承层

次。

![](./assets/12-03.png)

**蓝色的线就是我们说的原型链(**不过，要明确的真正重要的一点就是，这个连接存在于实例与构造函数的原型对象之间，而不是存在于实例与构造函数之间。**)**

<font style="color:#333333;"></font>

### 3 实例与原型
<font style="color:#333333;">当读取实例的属性时，如果找不到，就会查找与对象关联的原型中的属性，如果还查不到，就去找原型的原型，一直找到最顶层为止。</font>

```javascript
function Person() {

}
Person.prototype.name = 'Kevin';
var person = new Person();
person.name = 'Daisy';
console.log(person.name) // Daisy

delete person.name;
console.log(person.name) // Kevin

//Object提供了getPrototypeOf方法来找到对象的原型
console.log(Object.getPrototypeOf(person) === Person.prototype) // true
console.log(person.hasOwnProperty("name")); //false
person.name = 'Daisy';
console.log(person.hasOwnProperty("name")); //true
```

在这个例子中，我们给实例对象 person 添加了 name 属性，当我们打印 person.name 的时候，结果自然为 Daisy。

但是当我们删除了 person 的 name 属性时，读取 person.name，从 person 对象中找不到 name 属性就会从 person 的原型也就是 person.__proto__ ，也就是 Person.prototype中查找，最后找到了 name 属性，结果为 Kevin。



使用hasOwnProperty()方法可以检测一个属性是存在于实例中，还是存在于原型中。这个方法（不

要忘了它是从Object 继承来的）只在给定属性存在于对象实例中时，才会返回true。

### 4.用原型链实现继承
ECMAScript 中描述了原型链的概念，并将原型链作为实现继承的主要方法。其基本思想是利用原

型让一个引用类型继承另一个引用类型的属性和方法。简单回顾一下构造函数、原型和实例的关系：每

个构造函数都有一个原型对象，原型对象都包含一个指向构造函数的指针，而实例都包含一个指向原型

对象的内部指针。那么，假如我们让原型对象等于另一个类型的实例，结果会怎么样呢？显然，此时的

原型对象将包含一个指向另一个原型的指针，相应地，另一个原型中也包含着一个指向另一个构造函数

的指针。假如另一个原型又是另一个类型的实例，那么上述关系依然成立，如此层层递进，就构成了实

例与原型的链条。这就是所谓原型链的基本概念。----《javascript高级程序设计》

```javascript
function SuperType() {
	this.superName = 'super'
}
SuperType.prototype.getSuperValue = function(){
		return this.superName;
};
function SubType() {
	this.subName = 'sub'
}

//继承了SuperType
SubType.prototype = new SuperType();

SubType.prototype.getSubValue = function (){
return this.subName;
};

var instance = new SubType();
console.log(instance.getSuperValue()); //super

```

在上面的代码中，我们没有使用SubType 默认提供的原型，而是给它换了一个新原型；这个新原型

就是SuperType 的实例。于是，新原型不仅具有作为一个SuperType 的实例所拥有的全部属性和方法，

而且其内部还有一个指针，指向了SuperType 的原型。最终结果就是这样的：instance 指向SubType

的原型， SubType 的原型又指向SuperType 的原型。

原型链如下图所示:

![](./assets/12-04.png)

