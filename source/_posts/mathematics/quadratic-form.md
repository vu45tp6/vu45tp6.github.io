---
title: "從矩陣分解到橢球：二次型的幾何意義"
date: 2026-12-04 19:40:00
updated: 2026-12-04 19:40:00
tags: ["線性代數", "二次型", "矩陣分解"]
categories: ["Mathematics/數學"]
banner_img: /img/mathematics/quadratic-form/four-subspaces.png
mathjax: true
---

## 為什麼做這個工具？

在看 Gilbert Strang 的線性代數課程與筆記時，我很喜歡其中一段安排：從特徵值與對角化出發，接著討論對稱矩陣、正定性，再把矩陣寫成二次型，觀察它的曲面與截面。原本看起來像代數運算的矩陣分解，到了這裡，就能用圖形理解它在做什麼。

我做的 [Quadratic form 工具](/matrix/#quadratic-form)，就是想把這段過程畫出來。輸入矩陣與指定的數值，就能觀察二次型的曲面、等高線或等位曲面；也能切換座標，對照特徵值、特徵向量與圖形之間的關係。搭配 [Matrix decomposition](/matrix/#matrix-decomposition)，可以先看分解，再看同一個矩陣對應的幾何形狀。

以下依照筆記的脈絡，從實對稱矩陣開始說明。

## 從對角化到對稱矩陣

如果一個 $n\times n$ 矩陣 $A$ 有 $n$ 個線性獨立的特徵向量，把它們排成矩陣 $S$ 的各個欄，就能寫成

$$
AS=S\Lambda,\qquad A=S\Lambda S^{-1}.
$$

其中 $\Lambda$ 是由特徵值組成的對角矩陣。這就是特徵值分解：改用特徵向量作為基底之後，矩陣的作用變成各個方向上的個別伸縮。

對於實對稱矩陣 $A=A^T$，情況更好：特徵值都是實數，而且可以選出一組彼此正交、長度為一的特徵向量。將它們排成 $Q$，就有

$$
Q^TQ=I,\qquad Q^{-1}=Q^T,
$$

因此分解變成

$$
A=Q\Lambda Q^T.
$$

這是對稱矩陣的**譜分解（spectral decomposition）**。$Q$ 提供一組互相垂直的方向，$\Lambda$ 則記錄各方向的特徵值。接下來，這兩件事會直接出現在圖形裡。<sup id="cite-ref-1">[[1]](#ref-1)</sup>

## 把矩陣寫成二次型

矩陣乘上向量 $Ax$，得到的仍是向量；再從左邊乘上 $x^T$，就會得到一個數：

$$
q(x)=x^TAx.
$$

這個表達式稱為**二次型（quadratic form）**。例如

$$
A=\begin{bmatrix}a&b\\\\b&d\end{bmatrix}
$$

對應到

$$
q(x)=a x\_1^2+2b x\_1x\_2+d x\_2^2.
$$

對角線的元素決定平方項，兩個對稱的非對角元素則一起形成交叉項。當交叉項存在時，圖形的主軸通常不會與原本的座標軸對齊。

現在將 $A=Q\Lambda Q^T$ 代入，並改用主軸座標

$$
y=Q^Tx,\qquad x=Qy,
$$

就得到

$$
\begin{aligned}
q(x)&=x^TQ\Lambda Q^Tx\\\\
&=y^T\Lambda y\\\\
&=\sum\_{i=1}^{n}\lambda\_i y\_i^2.
\end{aligned}
$$

交叉項消失了。這裡的分解讓我們找到一組適合觀察圖形的座標：**沿著特徵向量的方向看，二次型就是各個平方項乘上對應的特徵值。**

## 正定性如何反映在曲面上？

對實對稱矩陣而言，如果每個非零向量都滿足

$$
x^TAx>0,
$$

就稱 $A$ 為**正定矩陣（positive definite matrix）**。由剛才的平方和可以看出，這等價於所有特徵值都大於零。

筆記第 27 講使用的例子，很適合看出這個差別：<sup id="cite-ref-2">[[2]](#ref-2)</sup>

$$
A=\begin{bmatrix}2&6\\\\6&d\end{bmatrix}.
$$

把二次型配方，就有

$$
\begin{aligned}
q(x)&=2x\_1^2+12x\_1x\_2+d x\_2^2\\\\
&=2(x\_1+3x\_2)^2+(d-18)x\_2^2.
\end{aligned}
$$

- 當 $d=20$，兩個平方項的係數都為正，曲面像向上開口的碗，原點是唯一的最小值點。
- 當 $d=18$，只剩下 $2(x\_1+3x\_2)^2$，沿著 $x\_1=-3x\_2$ 都能取到零。此時矩陣是半正定，曲面沿某個方向形成平坦的谷底。
- 當 $d=7$，二次型可以取正值，也可以取負值，原點成為鞍點。此時矩陣是不定矩陣。

配方與正交對角化都能把式子整理成平方項；正交對角化還會給出圖形互相垂直的主軸方向。

## 兩個變數：用水平面切出橢圓

當 $x=(x\_1,x\_2)^T$，可以把函數值當作高度，畫出三維曲面

$$
h=q(x\_1,x\_2).
$$

再放入水平面 $h=c$，兩者的交線就滿足

$$
q(x\_1,x\_2)=c.
$$

將這條交線對應到 $x\_1,x\_2$ 平面，就得到二次型的等高線。若 $A$ 正定且 $c>0$，這條等高線是橢圓。

<figure class="post-figure">
  <img class="post-image post-image--landscape" src="/img/mathematics/quadratic-form/surface-level.png" alt="二次型的碗狀曲面與高度為一的水平面相交，交線為橢圓" width="2000" height="1500">
  <figcaption class="image-caption post-image-caption">圖一、曲面與水平面 h = 1 的交線；底部虛線是它在座標平面上的等高線。</figcaption>
</figure>

以 Strang 教材中的矩陣為例：<sup id="cite-ref-3">[[3]](#ref-3)</sup>

$$
A=\begin{bmatrix}5&4\\\\4&5\end{bmatrix}.
$$

它的特徵值是 $9$ 與 $1$，可以取

$$
Q=\frac{1}{\sqrt{2}}\begin{bmatrix}1&-1\\\\1&1\end{bmatrix},\qquad
\Lambda=\begin{bmatrix}9&0\\\\0&1\end{bmatrix}.
$$

因此，在原座標中的等高線

$$
5x\_1^2+8x\_1x\_2+5x\_2^2=1,
$$

改用 $y=Q^Tx$ 後，就變成

$$
9y\_1^2+y\_2^2=1.
$$

特徵向量的正負號與排列可以不同；工具顯示的主軸順序可能與這裡不同，只要和對應的特徵值一致，就表示同一個二次型。

<figure class="post-figure">
  <img class="post-image" style="max-width:800px" src="/img/mathematics/quadratic-form/ellipse-principal.png" alt="同一橢圓在原座標中傾斜，在主軸座標中與座標軸對齊，半軸長分別為三分之一與一" width="2250" height="1144">
  <figcaption class="image-caption post-image-caption">圖二、同一條橢圓改用主軸座標表示，交叉項消失，半軸長為 1/3 與 1。</figcaption>
</figure>

一般來說，當特徵值都為正、$c>0$ 時，

$$
\sum\_{i=1}^{n}\lambda\_i y\_i^2=c
$$

可以整理成

$$
\sum\_{i=1}^{n}\frac{y\_i^2}{c/\lambda\_i}=1.
$$

所以，**特徵向量決定主軸方向，對應的半軸長為 $\sqrt{c/\lambda\_i}$**。特徵值越大，那個方向的曲面上升越快，在同一高度切出的半軸也越短。當 $c=1$，半軸長就是 $1/\sqrt{\lambda\_i}$。

## 三個變數：直接觀察橢球

如果 $x=(x\_1,x\_2,x\_3)^T$，完整的函數圖形還需要加上函數值這個維度。工具在這裡固定 $q(x)=c$，直接畫出三維空間中的等位曲面。

筆記使用的三階矩陣是

$$
A=\begin{bmatrix}
2&-1&0\\\\
-1&2&-1\\\\
0&-1&2
\end{bmatrix}.
$$

它的三個特徵值為

$$
2-\sqrt{2},\qquad 2,\qquad 2+\sqrt{2},
$$

全部大於零。因此 $q(x)=1$ 在主軸座標中是

$$
(2-\sqrt{2})y\_1^2+2y\_2^2+(2+\sqrt{2})y\_3^2=1.
$$

這是一個橢球面，三個主軸沿著三個特徵向量，半軸長依序約為 $1.307$、$0.707$ 與 $0.541$。

<figure class="post-figure">
  <img class="post-image post-image--landscape" src="/img/mathematics/quadratic-form/ellipsoid.png" alt="三階正定矩陣所對應的橢球等位曲面，三條彩色線標示互相垂直的主軸" width="2000" height="1500">
  <figcaption class="image-caption post-image-caption">圖三、三個變數的二次型在 q(x) = 1 時形成橢球面，三條線標示主軸方向。</figcaption>
</figure>

兩個變數時，我們畫出曲面，再用水平面切出橢圓；三個變數時，則固定函數值，在三維空間中觀察橢球面。這就是工具中兩種圖形的差別。

## 在工具裡對照分解與圖形

可以先用上面的二階矩陣試一次：

```text
[5 4; 4 5]
```

1. 打開 [Matrix decomposition](/matrix/#matrix-decomposition)，輸入矩陣，選擇 **Spectral decomposition**，按下「計算」，查看 $Q$、$\Lambda$ 與特徵值。
2. 切換到 **Quadratic form**，將 $c$ 設為 `1`、範圍設為 `±1.2`，Vector domain 選擇 **ℝ**。
3. 在 **Coordinates** 中切換 **Original** 與 **Principal**，觀察原座標與主軸座標下的圖形，並對照畫面上的二次型公式。

要看三維橢球，則輸入

```text
[2 -1 0; -1 2 -1; 0 -1 2]
```

保持 $c=1$，範圍可設為 `±1.5`。此時三個座標軸都是向量的分量，函數值已固定為一。

矩陣請使用半形符號輸入，空格分隔同一列的元素，分號分隔不同列。當矩陣正定時，也可以試著改變 $c$：取正值時得到不同大小的橢圓或橢球；取零時只剩原點；取負值時沒有滿足等式的實數點。

這個工具想呈現的，就是從 $A=Q\Lambda Q^T$ 到 $x^TAx=c$ 之間的連結：分解中的方向與數值，可以直接在圖形的主軸與長短上看見。

## 參考資料

本文依《Linear Algebra Note II》第 17、22 講，以及《Linear Algebra Note III》第 25、27 講的脈絡整理；三張示意圖使用 MATLAB 依文中矩陣繪製，文章背景取自 Strang《Introduction to Linear Algebra》第 4 版封面的四個基本子空間圖。

1. <span id="ref-1"></span>Gilbert Strang，〈[Lecture 25: Symmetric Matrices and Positive Definiteness](https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/resources/lecture-25-symmetric-matrices-and-positive-definiteness/)〉，MIT OpenCourseWare，18.06 Linear Algebra。[返回文章](#cite-ref-1)

2. <span id="ref-2"></span>Gilbert Strang，〈[Lecture 27: Positive Definite Matrices and Minima](https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/resources/lecture-27-positive-definite-matrices-and-minima/)〉，MIT OpenCourseWare，18.06 Linear Algebra。[返回文章](#cite-ref-2)

3. <span id="ref-3"></span>Gilbert Strang，*Introduction to Linear Algebra*，第 4 版，Wellesley-Cambridge Press，2009，§6.4–6.5，特別是 pp. 346–348 的橢圓與主軸說明。[返回文章](#cite-ref-3)
