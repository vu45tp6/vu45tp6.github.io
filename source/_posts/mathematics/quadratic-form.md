---
title: "二次型的幾何意義"
date: 2026-12-04 19:40:00
updated: 2026-12-04 21:00:45
tags: ["線性代數", "二次型", "矩陣分解"]
categories: ["Mathematics/數學"]
banner_img: /img/mathematics/quadratic-form/four-subspaces.png
mathjax: true
---

<link rel="stylesheet" href="/css/quadratic-article.css?v=20261204-1">

二次型（quadratic form）將向量 $x$ 對應到一個數值 $q(x)=x^TAx$。當 $A$ 是實對稱矩陣時，二次型的曲面、等高線與等位曲面，會直接反映矩陣的特徵值、特徵向量與正定性。

透過正交對角化，可以找出圖形的主軸方向；再固定函數值，就能看出橢圓或橢球的半軸長如何由特徵值決定。

## 特徵向量與對角化

設 $A$ 是一個 $n\times n$ 實矩陣。如果非零向量 $v\_i$ 滿足

$$
Av\_i=\lambda\_i v\_i,
$$

就稱 $v\_i$ 為對應特徵值 $\lambda\_i$ 的特徵向量。這個等式的意思是：在 $v\_i$ 的方向上，矩陣乘法的結果是乘上一個數 $\lambda\_i$。

假設 $A$ 有 $n$ 個線性獨立的特徵向量，依序放進矩陣的各個欄：

$$
S=\begin{bmatrix}v\_1&\cdots&v\_n\end{bmatrix},
$$

並將對應的特徵值以相同順序排在對角線上：

$$
\Lambda=\operatorname{diag}(\lambda\_1,\ldots,\lambda\_n).
$$

左乘 $A$，就是讓 $A$ 分別作用在每一個欄向量。因此

$$
\begin{aligned}
AS&=\begin{bmatrix}Av\_1&\cdots&Av\_n\end{bmatrix}\\\\
&=\begin{bmatrix}\lambda\_1v\_1&\cdots&\lambda\_nv\_n\end{bmatrix}\\\\
&=S\Lambda.
\end{aligned}
$$

因為各欄線性獨立，$S$ 可逆，所以

$$
S^{-1}AS=\Lambda,\qquad A=S\Lambda S^{-1}.
$$

這就是**對角化**：改用特徵向量作為基底，矩陣的作用便由對角矩陣 $\Lambda$ 表示。分解式是把各個特徵方程合併成矩陣方程後得到的結果。

一般矩陣不一定有足夠的線性獨立特徵向量。即使可以對角化，$S$ 的各欄也不一定互相垂直，因此還不能把 $S^{-1}$ 換成 $S^T$。

## 實對稱矩陣的正交對角化

當 $A=A^T$，對稱性帶來的關鍵關係是

$$
(Av)^Tw=v^TA^Tw=v^TAw.
$$

也就是說，在內積中，讓 $A$ 作用於左邊或右邊的向量，結果相同。由這個關係，可以逐步得到實數特徵值與正交特徵向量。<sup id="cite-ref-1">[[1]](#ref-1)</sup>

正交對角化要找的是兩兩垂直、長度皆為一的特徵向量，稱為**單範正交（orthonormal）特徵向量**。

### 特徵值為實數

證明時先允許特徵值 $\lambda$ 與非零特徵向量 $v$ 是複數，並以 $v^H=\overline{v}^{\,T}$ 表示共軛轉置。由 $Av=\lambda v$ 可得

$$
v^HAv=\lambda v^Hv.
$$

實對稱矩陣也滿足 $A^H=A$。因此，純量 $v^HAv$ 等於它自己的共軛：

$$
\overline{v^HAv}=v^HA^Hv=v^HAv,
$$

所以 $v^HAv$ 為實數。另一方面，

$$
v^Hv=\sum\_{i=1}^{n}|v\_i|^2>0,
$$

因而

$$
\lambda=\frac{v^HAv}{v^Hv}\in\mathbb R.
$$

既然 $\lambda$ 是實數，求解實係數方程 $(A-\lambda I)v=0$ 時，就能選取非零的實特徵向量。以下都使用實向量與一般轉置。

### 相異特徵值的特徵向量互相正交

設

$$
Av=\lambda v,\qquad Aw=\mu w,
$$

且 $\lambda\ne\mu$。同一個純量 $v^TAw$ 有兩種計算方式：

$$
\begin{aligned}
v^TAw&=v^T(\mu w)=\mu v^Tw,\\\\
v^TAw&=(Av)^Tw=\lambda v^Tw.
\end{aligned}
$$

兩式相減，得到

$$
(\lambda-\mu)v^Tw=0.
$$

因為特徵值相異，必有 $v^Tw=0$。因此，對應不同特徵值的特徵向量一定互相垂直。

### 重複特徵值與完整的特徵向量組

如果特徵值重複，前面的相減不能直接推出正交。例如，單位矩陣 $I\_2$ 的向量 $(1,0)^T$ 與 $(1,1)^T$ 都對應特徵值 $1$，但兩者並不垂直。

還需要說明的是：實對稱矩陣即使有重複特徵值，仍然能選出完整的 $n$ 個單範正交特徵向量。這可以用逐次降低維度的方式證明。<sup id="cite-ref-3">[[3]](#ref-3)</sup>

先取一個長度為一的實特徵向量 $q\_1$，滿足 $Aq\_1=\lambda\_1q\_1$。令 $W=q\_1^\perp$，即所有與 $q\_1$ 垂直的向量所形成的子空間。對任意 $w\in W$，

$$
\begin{aligned}
q\_1^TAw&=(Aq\_1)^Tw\\\\
&=\lambda\_1q\_1^Tw=0.
\end{aligned}
$$

因此 $Aw$ 仍在 $W$ 中，$A$ 不會把這個子空間中的向量送到子空間之外。

在 $W$ 中選一組單範正交基底，將它們排成 $n\times(n-1)$ 矩陣 $U$。令 $P=\begin{bmatrix}q\_1&U\end{bmatrix}$，則 $P$ 是正交矩陣，而且

$$
P^TAP=\begin{bmatrix}\lambda\_1&0\\\\0&B\end{bmatrix},
\qquad B=U^TAU.
$$

對稱性讓右上與左下的分塊同時為零；剩下的 $(n-1)\times(n-1)$ 矩陣 $B$ 仍滿足

$$
B^T=U^TA^TU=U^TAU=B.
$$

一階實對稱矩陣顯然有單位特徵向量。假設較低維度的實對稱矩陣都能選出單範正交特徵向量，就可以對 $B$ 使用這個結論。若 $Bz=\mu z$，因為 $W$ 在 $A$ 的作用下保持不變，便有

$$
A(Uz)=U(Bz)=\mu(Uz).
$$

因此，$B$ 的特徵向量經 $U$ 映回 $W$ 後，就是 $A$ 的特徵向量；$U^TU=I$ 也保留它們的長度與正交性。再加上 $q\_1$，就得到 $n$ 個單範正交特徵向量。這完成了歸納，而過程沒有要求特徵值互異。

實際計算時，同一特徵空間內的基底也可以用 Gram–Schmidt 方法正交化。因為同一特徵值的特徵向量之線性組合，仍在原來的特徵空間內，正交化不會破壞特徵向量的性質。將各向量再除以自己的長度，即得到單範正交基底。

### 由正交特徵向量得到譜分解

把選出的單範正交特徵向量排成

$$
Q=\begin{bmatrix}q\_1&\cdots&q\_n\end{bmatrix}.
$$

$Q^TQ$ 的第 $(i,j)$ 個元素就是內積 $q\_i^Tq\_j$：當 $i=j$ 時為 $1$，當 $i\ne j$ 時為 $0$。所以

$$
Q^TQ=I,\qquad Q^{-1}=Q^T.
$$

再將每個 $Aq\_i=\lambda\_iq\_i$ 合併，得到 $AQ=Q\Lambda$。右乘 $Q^T$，便有

$$
\boxed{A=Q\Lambda Q^T}.
$$

等價地，

$$
Q^TAQ=\Lambda.
$$

這就是實對稱矩陣的**譜分解（spectral decomposition）**，也稱為正交對角化。如果把這個正交矩陣記成 $S$，也可以寫 $A=S\Lambda S^T$；其中不可省略的條件是 $S^TS=I$。

## 二階矩陣的分解計算

取實對稱矩陣

$$
A=\begin{bmatrix}5&4\\\\4&5\end{bmatrix}.
$$

特徵值由特徵方程決定：

$$
\begin{aligned}
\det(A-\lambda I)&=(5-\lambda)^2-16\\\\
&=(\lambda-9)(\lambda-1)=0.
\end{aligned}
$$

所以 $\lambda\_1=9$、$\lambda\_2=1$。分別解 $(A-9I)v=0$ 與 $(A-I)v=0$：前者要求兩個分量相等，後者要求兩個分量互為相反數，因此可取

$$
v\_1=\begin{bmatrix}1\\\\1\end{bmatrix},
\qquad
v\_2=\begin{bmatrix}-1\\\\1\end{bmatrix}.
$$

兩者內積為零，長度都是 $\sqrt 2$。除以長度後，

$$
q\_1=\frac{1}{\sqrt 2}\begin{bmatrix}1\\\\1\end{bmatrix},
\qquad
q\_2=\frac{1}{\sqrt 2}\begin{bmatrix}-1\\\\1\end{bmatrix}.
$$

將它們排成各欄，就得到

$$
Q=\frac{1}{\sqrt 2}\begin{bmatrix}1&-1\\\\1&1\end{bmatrix},
\qquad
\Lambda=\begin{bmatrix}9&0\\\\0&1\end{bmatrix}.
$$

$Q$ 的各欄來自正規化後的特徵向量，$\Lambda$ 的對角元素則是相同順序的特徵值。將分解乘回去，

$$
\begin{aligned}
Q\Lambda Q^T
&=9q\_1q\_1^T+q\_2q\_2^T\\\\
&=\frac92\begin{bmatrix}1&1\\\\1&1\end{bmatrix}
+\frac12\begin{bmatrix}1&-1\\\\-1&1\end{bmatrix}\\\\
&=\begin{bmatrix}5&4\\\\4&5\end{bmatrix}=A.
\end{aligned}
$$

每個 $q\_iq\_i^T$ 都把向量投影到 $q\_i$ 的方向；譜分解則將這些方向上的投影，分別乘上特徵值後相加。接著把同一個分解放進二次型，就能看出各方向如何決定圖形。

## 二次型與主軸座標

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

對實向量而言，即使一開始給定的矩陣不對稱，也有

$$
x^TAx=x^T\left(\frac{A+A^T}{2}\right)x.
$$

這是因為純量 $x^TAx$ 與它的轉置 $x^TA^Tx$ 相等。因此，二次型總能用實對稱矩陣表示。

換座標時，正交性還有另一個作用。一般令 $x=Sy$，二次型會變成

$$
q(Sy)=y^T(S^TAS)y.
$$

但一般對角化給出的是 $S^{-1}AS=\Lambda$，並不保證 $S^TAS$ 也為對角矩陣。使用正交矩陣 $Q$ 時，$Q^T=Q^{-1}$，這兩個式子才會一致。

因此，將 $A=Q\Lambda Q^T$ 代入，並改用主軸座標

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

交叉項消失了。分解給出一組適合觀察圖形的座標：**沿著特徵向量的方向看，二次型就是各個平方項乘上對應的特徵值。**

這個座標變換的每個分量是 $y\_i=q\_i^Tx$，也就是向量 $x$ 沿主軸 $q\_i$ 的帶正負號投影分量；反過來，

$$
x=Qy=\sum\_{i=1}^{n}y\_iq\_i.
$$

而且

$$
x^Tx=y^TQ^TQy=y^Ty.
$$

所以改用主軸座標只改變表示同一個向量所用的基底，並不改變它的長度。正交座標變換可以包含座標軸的旋轉或反向。

對前面的二階矩陣，$y=Q^Tx$ 具體寫成

$$
y\_1=\frac{x\_1+x\_2}{\sqrt2},
\qquad
y\_2=\frac{-x\_1+x\_2}{\sqrt2}.
$$

因此，原座標下的

$$
q(x)=5x\_1^2+8x\_1x\_2+5x\_2^2
$$

改用主軸座標表示後，就是

$$
q(Qy)=9y\_1^2+y\_2^2.
$$

沿著單一主軸 $q\_i$ 取 $x=tq\_i$，則 $q(tq\_i)=\lambda\_i t^2$。特徵值直接給出這個方向上平方項的係數。

## 正定性如何反映在曲面上？

對實對稱矩陣而言，如果每個非零向量都滿足

$$
x^TAx>0,
$$

就稱 $A$ 為**正定矩陣（positive definite matrix）**。

如果所有 $\lambda\_i>0$，因為 $x\ne0$ 等價於 $y\ne0$，平方和 $\sum\_i\lambda\_i y\_i^2$ 必定為正。反過來，如果 $A$ 正定，取非零向量 $x=q\_i$，就有

$$
q\_i^TAq\_i=\lambda\_iq\_i^Tq\_i=\lambda\_i>0.
$$

所以，實對稱矩陣正定，恰好等價於每一個特徵值都為正數。

以這個二階實對稱矩陣為例：<sup id="cite-ref-2">[[2]](#ref-2)</sup>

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

<figure class="post-figure qf-figure" data-qf-kind="surface">
  <div class="qf-toolbar" hidden><span>拖曳旋轉 · 滾輪或雙指縮放</span><button type="button" data-qf-fullscreen>全螢幕</button></div>
  <div class="qf-stage">
    <div class="qf-plot" role="img" aria-label="二次型曲面、水平截面與等高線，可拖曳旋轉與縮放" aria-describedby="qf-caption-surface"></div>
    <div class="qf-fallback"><img class="post-image post-image--landscape" src="/img/mathematics/quadratic-form/surface-level.png" alt="二次型的碗狀曲面與高度為一的水平面相交，交線為橢圓" width="2000" height="1500"></div>
  </div>
  <figcaption class="image-caption post-image-caption" id="qf-caption-surface">圖一、曲面與水平面 h = 1 的交線；底部虛線是它在座標平面上的等高線。</figcaption>
</figure>

對前面的二階矩陣，取 $c=1$，原座標中的等高線為

$$
5x\_1^2+8x\_1x\_2+5x\_2^2=1.
$$

在主軸座標中，同一條曲線的方程式為

$$
9y\_1^2+y\_2^2=1.
$$

特徵向量的正負號與排列可以不同；工具顯示的主軸順序可能與這裡不同，只要和對應的特徵值一致，就表示同一個二次型。

<figure class="post-figure qf-figure" data-qf-kind="ellipse">
  <div class="qf-stage">
    <div class="qf-plot" role="img" aria-label="同一條橢圓在原座標與主軸座標中的表示" aria-describedby="qf-caption-ellipse"></div>
    <div class="qf-fallback"><img class="post-image" style="max-width:800px" src="/img/mathematics/quadratic-form/ellipse-principal.png" alt="同一橢圓在原座標中傾斜，在主軸座標中與座標軸對齊，半軸長分別為三分之一與一" width="2250" height="1144"></div>
  </div>
  <figcaption class="image-caption post-image-caption" id="qf-caption-ellipse">圖二、兩張圖使用相同的尺度。左圖虛線標示主軸方向，右圖的半軸長為 1/3 與 1。</figcaption>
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

如果 $x=(x\_1,x\_2,x\_3)^T$，完整的函數圖形需要四個座標：三個輸入分量，再加上函數值。固定 $q(x)=c$ 後，便可直接畫出三維空間中的等位曲面。

再看一個三階實對稱矩陣：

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

<figure class="post-figure qf-figure" data-qf-kind="ellipsoid">
  <div class="qf-toolbar" hidden><span>拖曳旋轉 · 滾輪或雙指縮放</span><button type="button" data-qf-fullscreen>全螢幕</button></div>
  <div class="qf-stage">
    <div class="qf-plot" role="img" aria-label="三階正定矩陣的橢球等位曲面與三條主軸，可拖曳旋轉與縮放" aria-describedby="qf-caption-ellipsoid"></div>
    <div class="qf-fallback"><img class="post-image post-image--landscape" src="/img/mathematics/quadratic-form/ellipsoid.png" alt="三階正定矩陣所對應的橢球等位曲面，以三種線型標示互相垂直的主軸" width="2000" height="1500"></div>
  </div>
  <figcaption class="image-caption post-image-caption" id="qf-caption-ellipsoid">圖三、q(x) = 1 的橢球面；q₁、q₂、q₃ 標示三個主軸方向。</figcaption>
</figure>

兩個變數時，函數曲面可以用水平面切出橢圓；三個變數時，固定函數值所得到的等位曲面，則是三維空間中的橢球面。

## 工具操作

[Quadratic form](/matrix/#quadratic-form) 可輸入矩陣、指定函數值 $c$，並切換原座標與主軸座標。[Matrix decomposition](/matrix/#matrix-decomposition) 則可查看矩陣分解、特徵值與特徵向量。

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

## 參考資料

1. <span id="ref-1"></span>Gilbert Strang，〈[Lecture 25: Symmetric Matrices and Positive Definiteness](https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/resources/lecture-25-symmetric-matrices-and-positive-definiteness/)〉，MIT OpenCourseWare，18.06 Linear Algebra。[返回文章](#cite-ref-1)

2. <span id="ref-2"></span>Gilbert Strang，〈[Lecture 27: Positive Definite Matrices and Minima](https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/resources/lecture-27-positive-definite-matrices-and-minima/)〉，MIT OpenCourseWare，18.06 Linear Algebra。[返回文章](#cite-ref-2)

3. <span id="ref-3"></span>Gilbert Strang，*Introduction to Linear Algebra*，第 4 版，Wellesley-Cambridge Press，2009，§6.2，pp. 298–300；§6.4，pp. 330–335；§6.5，pp. 342–348。分別說明特徵向量與對角化、實對稱矩陣的譜定理，以及正定性與主軸。文章背景圖取自本書封面的四個基本子空間示意圖。[返回文章](#cite-ref-3)

4. ccjou，〈[實對稱矩陣可正交對角化的證明](https://ccjou.wordpress.com/2011/02/09/實對稱矩陣可正交對角化的證明/)〉，《線代啟示錄》，2011-02-09。

5. ccjou，〈[二次型與正定矩陣](https://ccjou.wordpress.com/2009/10/21/二次型與正定矩陣/)〉，《線代啟示錄》，2009-10-21。

<script src="/js/quadratic-article.js?v=20261204-1" defer></script>
