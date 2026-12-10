export type CourseId = 'cv' | 'ml';
export type ModuleKind = 'essentials' | 'reference' | 'drill' | 'lecture';

export interface CourseModule {
  slug: string;
  code: string;
  title: string;
  shortTitle: string;
  summary: string;
  kind: ModuleKind;
  hasLabs?: boolean;
  questionCount?: number;
  notOnExam?: boolean;
}

export interface CourseMeta {
  id: CourseId;
  title: string;
  shortTitle: string;
  description: string;
  fontName: string;
  legacyPath: string;
  modules: CourseModule[];
}

export const CV_MODULES: CourseModule[] = [
  {
    slug: 'ess',
    code: '★',
    title: 'Exam Essentials & Checklist',
    shortTitle: 'Essentials',
    summary: 'Consolidated study checklist with confidence ticks across all 9 Computer Vision lectures.',
    kind: 'essentials',
  },
  {
    slug: 'math',
    code: '∑',
    title: 'CV Math Basics',
    shortTitle: 'Math Basics',
    summary: 'Core linear algebra, derivatives, convolutions, and homogeneous geometry formulas.',
    kind: 'reference',
  },
  {
    slug: 'mcq',
    code: 'Q',
    title: 'MCQ Drill (143 Questions)',
    shortTitle: 'MCQ Drill',
    summary: 'Past exam and quiz multiple-choice questions across all CV lectures with explanations.',
    kind: 'drill',
    questionCount: 143,
  },
  {
    slug: 't01',
    code: '01',
    title: 'Intro & Linear Filters',
    shortTitle: 'Filters',
    summary: 'Image representation, convolution vs correlation, Gaussian & separable filters, noise removal.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't02',
    code: '02',
    title: 'Image Gradients & Edges',
    shortTitle: 'Gradients',
    summary: 'Sobel/Prewitt operators, Derivative of Gaussian, Laplacian of Gaussian, and Canny edge detection.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't03',
    code: '03',
    title: 'Image Features (HOG & SIFT)',
    shortTitle: 'HOG & SIFT',
    summary: 'Harris corners, DoG scale-space extrema, orientation assignment, SIFT/HOG descriptors & ratio matching.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't04',
    code: '04',
    title: 'Face Detection & Recognition',
    shortTitle: 'Faces',
    summary: 'Viola–Jones Haar features, integral images, AdaBoost cascades, Eigenfaces & Fisherfaces.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't05',
    code: '05',
    title: 'Object Recognition by Bag-of-Words',
    shortTitle: 'Bag of Words',
    summary: 'Local descriptor sampling, k-means visual vocabulary, TF-IDF histograms & spatial pyramids.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't06',
    code: '06',
    title: 'Convolutional Neural Networks',
    shortTitle: 'CNNs',
    summary: 'Receptive fields, parameter sharing, residual connections, normalization, and classic backbones.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't07',
    code: '07',
    title: 'Object Detection',
    shortTitle: 'Detection',
    summary: 'IoU, NMS, mAP, R-CNN family, FPN, YOLO/SSD anchors, and focal loss.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't08',
    code: '08',
    title: 'Attention & Transformers',
    shortTitle: 'Transformers',
    summary: 'Scaled dot-product self-attention, positional embeddings, ViT patches, and DETR queries.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't09',
    code: '09',
    title: 'Image Segmentation',
    shortTitle: 'Segmentation',
    summary: 'Semantic, instance & panoptic segmentation, U-Net skip connections, FCNs, and Mask R-CNN.',
    kind: 'lecture',
    hasLabs: true,
  },
];

export const ML_MODULES: CourseModule[] = [
  {
    slug: 'ess',
    code: '★',
    title: 'Exam Essentials & 10-Day Plan',
    shortTitle: 'Essentials',
    summary: '10-day study schedule, 12-question diagnostic with reveal recall mode, and confidence tracker.',
    kind: 'essentials',
  },
  {
    slug: 't01',
    code: '01',
    title: 'Introduction to ML',
    shortTitle: 'Intro to ML',
    summary: 'Mitchell T-P-E framework, learning paradigms, history anchors, and course taxonomy.',
    kind: 'lecture',
  },
  {
    slug: 't02',
    code: '02',
    title: 'Supervised Learning',
    shortTitle: 'Supervised',
    summary: 'Empirical risk minimization, squared & hinge loss, gradient descent, scaling, and data splits.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't03',
    code: '03',
    title: 'Lazy Learning: k-NN, IBL, CBR',
    shortTitle: 'Lazy Learning',
    summary: 'Voronoi boundaries, Minkowski & weighted k-NN, IB1–IB3, CNN/ENN/DROP3, and 4-RE CBR cycle.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't04',
    code: '04',
    title: 'Model Evaluation & Drill (44 Q)',
    shortTitle: 'Evaluation',
    summary: 'ROC/PR curves, k-fold CV, statistical tests (CD = 1.17), bias-variance, plus 44-question interactive drill.',
    kind: 'drill',
    hasLabs: true,
    questionCount: 44,
  },
  {
    slug: 't05',
    code: '05',
    title: 'Support Vector Machines',
    shortTitle: 'SVM',
    summary: 'Maximum-margin geometry, soft-margin slack C, dual formulation, Mercer kernels, and RBF γ.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't06',
    code: '06',
    title: 'Feature Selection',
    shortTitle: 'Feature Selection',
    summary: 'Filter, wrapper, and embedded selectors, Relief/mRMR, leakage-safe pipelines, and trees/RFs.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't07',
    code: '07',
    title: 'Clustering I: Hierarchical',
    shortTitle: 'Clustering I',
    summary: 'Proximity matrices, agglomerative linkages (single, complete, average, Ward), and dendrogram cuts.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't08',
    code: '08',
    title: 'Clustering II: K-Means, FCM, EM',
    shortTitle: 'Clustering II',
    summary: 'Hard K-means, Fuzzy C-means membership, GMM posteriors via EM, and Silhouette/DBI/CH indices.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't09',
    code: '09',
    title: 'Factor Analysis: PCA & ICA',
    shortTitle: 'Factor Analysis',
    summary: 'Variance maximization & eigendecomposition in PCA, whitening, non-Gaussianity & FastICA.',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't10',
    code: '10',
    title: 'Visualization: MDS, Isomap, SOM',
    shortTitle: 'Visualization',
    summary: 'Classical & stress MDS, geodesic Isomap graphs, and Kohonen Self-Organizing Maps (BMU/neighborhoods).',
    kind: 'lecture',
    hasLabs: true,
  },
  {
    slug: 't11',
    code: '11',
    title: 'Recommender Systems',
    shortTitle: 'Recommenders',
    summary: 'Not on exam · Reference notes covering collaborative filtering, matrix factorization & cold start.',
    kind: 'lecture',
    notOnExam: true,
  },
  {
    slug: 't12',
    code: '12',
    title: 'Bias, Fairness & EU AI Act',
    shortTitle: 'Fairness',
    summary: 'Group fairness metrics, impossibility theorems, exposure auditing, mitigation, and EU AI Act risk tiers.',
    kind: 'lecture',
    hasLabs: true,
  },
];

export const ML_EXAM_TOPIC_SLUGS = ML_MODULES.filter(
  (m) => m.slug !== 'ess' && !m.notOnExam
).map((m) => m.slug);

export const COURSES: Record<CourseId, CourseMeta> = {
  cv: {
    id: 'cv',
    title: 'Computer Vision',
    shortTitle: 'CV',
    description: 'From linear filters and SIFT/HOG descriptors through Viola–Jones, CNNs, Object Detection, Vision Transformers, and Segmentation.',
    fontName: 'Figtree',
    legacyPath: 'computer-vision/cv-reviewer-all-lectures.html',
    modules: CV_MODULES,
  },
  ml: {
    id: 'ml',
    title: 'Machine Learning',
    shortTitle: 'ML',
    description: 'From supervised ERM, lazy learning, evaluation stats, and SVMs through clustering, PCA/ICA, manifold maps, recommenders, and fairness.',
    fontName: 'Overpass',
    legacyPath: 'machine-learning/ml-megareviewer.html',
    modules: ML_MODULES,
  },
};

export function getCourse(id: CourseId): CourseMeta {
  return COURSES[id];
}

export function getModule(courseId: CourseId, slug: string): CourseModule | undefined {
  return COURSES[courseId].modules.find((m) => m.slug === slug);
}
