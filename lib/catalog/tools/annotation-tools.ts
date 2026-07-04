import type { Tool } from '@/lib/catalog/types';

export const annotationTools: Tool[] = [
  {
    id: 'annotation-viewer',
    name: 'Universal Annotation Tool & Dataset Builder',
    description: 'Draw, edit, and inspect image annotations with interactive canvas and COCO, LabelMe, and YOLO import/export support.',
    fullDescription:
      'Draw annotations (bounding boxes, polygons, circles, lines) on images for machine learning datasets (like window, door, facade, or object detection training datasets). Manage classes, and import/export datasets in COCO, LabelMe, and YOLO formats with a real-time synchronized JSON editor.',
    categoryId: 'annotation-tools',
    category: 'Annotation Tools',
    family: 'developer',
    icon: '🎨',
    rating: 4.8,
    reviews: 0,
    available: true,
    subdomainSlug: 'annotation-tool',
    keywords: [
      'image annotation tool',
      'coco dataset builder',
      'labelme editor',
      'yolo bounding box maker',
      'annotation viewer',
      'window door annotation',
      'machine learning annotation',
      'computer vision labeler',
      'dataset marking tool',
      'object detection annotator'
    ],
    howToSteps: [
      {
        name: 'Upload Image or PDF',
        text: 'Select and load your target image file or multi-page PDF document. Pages will load into the preview slider below the canvas.',
      },
      {
        name: 'Select Class Label and Draw Shapes',
        text: 'Create classification classes and use the square, circle, triangle, line, polygon, or point marker drawing tools to outline objects directly on the canvas.',
      },
      {
        name: 'Refactor and Apply Metadata',
        text: 'Add custom field schemas (like difficulty, occlusions, tags) to shapes. Use the JSON editor drawer to refactor class names, offsets, or coordinate scale factor.',
      },
      {
        name: 'Export Dataset Files',
        text: 'Select your target computer vision formatting (COCO JSON, LabelMe JSON, or YOLO text) and click to trigger local download of your dataset files.',
      },
    ],
    faq: [
      {
        question: 'Are my uploaded files and datasets sent to a server?',
        answer: 'No. The entire process (file rendering, canvas calculations, and dataset formatting exports) is executed 100% locally in your browser. None of your data ever leaves your computer.',
      },
      {
        question: 'Can I import and edit existing datasets?',
        answer: 'Yes. You can import existing annotations in COCO JSON, LabelMe JSON, or YOLO text formats by drag-dropping the JSON/text files to edit them.',
      },
      {
        question: 'How does multi-page PDF support work?',
        answer: 'When a multi-page PDF is loaded, it renders each page as a canvas background. You can select pages using the preview thumbnails below the canvas to manage drawings for each page independently.',
      },
      {
        question: 'Does the tool support shape resizing, rotating, and locked layers?',
        answer: 'Yes. All active shapes feature standard resize and rotate anchors on the canvas. You can toggle layer visibility and lock attributes to prevent accidental modifications.',
      },
    ],
  },
];
