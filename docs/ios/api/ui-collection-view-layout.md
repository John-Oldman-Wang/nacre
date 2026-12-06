---
type: reference
native: UICollectionViewLayout
---

# `UICollectionViewLayout`

**`UICollectionViewLayout`** 表示决定 [`UICollectionView`](ui-collection-view.md) 里单元格怎么排的对象。它是布局对象的基类，[`UICollectionView()`](ui-collection-view/constructor.md) 要的参数和 [`collectionViewLayout`](ui-collection-view/collectionviewlayout.md) 读出来的都是这个类型。

它自己没有成员。现在能用的布局只有 [`UICollectionViewCompositionalLayout`](ui-collection-view-compositional-layout.md) 建出来的列表布局。

**继承关系**：`EventTarget` → `NSObject` → `UICollectionViewLayout`

## 构造函数

不能用 `new` 创建，`new UICollectionViewLayout()` 抛 `TypeError`，`new` 它的子类也一样。用 [`UICollectionViewCompositionalLayout.layoutWithListConfiguration()`](ui-collection-view-compositional-layout/layoutwithlistconfiguration.md) 建布局。

## 对应的 iOS API

`UICollectionViewLayout`。ObjC 里通过继承它、覆写它的方法来自定义布局。系统不调用 JS 子类覆写的方法，所以 JS 里不能这样自定义布局，见[继承原生类](native-classes.md#继承原生类)。

## 参见

- [`UICollectionViewCompositionalLayout`](ui-collection-view-compositional-layout.md)
- [`UICollectionView`](ui-collection-view.md)
