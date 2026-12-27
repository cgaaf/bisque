// Generated from src/types.rx: change that.

// Types the parts share, as names .rx can import.
//
// They are aliases of the definitions in internal/impl/types.ts, written with `import("…")` on purpose: the compiler
// binds every name imported from a JS or TS module as a value, so `import { ButtonProps } from "./internal/impl/types.ts"`
// leaves an import the bundler rejects ("ButtonProps is not exported"). A type imported from an .rx module binds
// nothing. For a tag that has no alias yet, add one here.

export type PartProps = import("../src/internal/impl/types.ts").PartProps;

export type TransitionStatus = "starting" | "ending" | undefined;

export type DivProps = import("../src/internal/impl/types.ts").ElementProps<"div">;

export type SpanProps = import("../src/internal/impl/types.ts").ElementProps<"span">;

export type TimeProps = import("../src/internal/impl/types.ts").ElementProps<"time">;

export type KbdProps = import("../src/internal/impl/types.ts").ElementProps<"kbd">;

export type ButtonProps = import("../src/internal/impl/types.ts").ElementProps<"button">;

export type InputProps = import("../src/internal/impl/types.ts").ElementProps<"input">;

export type TextareaProps = import("../src/internal/impl/types.ts").ElementProps<"textarea">;

export type LabelProps = import("../src/internal/impl/types.ts").ElementProps<"label">;

export type FormProps = import("../src/internal/impl/types.ts").ElementProps<"form">;

export type FieldsetProps = import("../src/internal/impl/types.ts").ElementProps<"fieldset">;

export type LegendProps = import("../src/internal/impl/types.ts").ElementProps<"legend">;

export type OutputProps = import("../src/internal/impl/types.ts").ElementProps<"output">;

export type AnchorProps = import("../src/internal/impl/types.ts").ElementProps<"a">;

export type ImageProps = import("../src/internal/impl/types.ts").ElementProps<"img">;

export type HeadingProps = import("../src/internal/impl/types.ts").ElementProps<"h2">;

export type ParagraphProps = import("../src/internal/impl/types.ts").ElementProps<"p">;

export type ListProps = import("../src/internal/impl/types.ts").ElementProps<"ul">;

export type ListItemProps = import("../src/internal/impl/types.ts").ElementProps<"li">;

export type NavProps = import("../src/internal/impl/types.ts").ElementProps<"nav">;

export type DialogElementProps = import("../src/internal/impl/types.ts").ElementProps<"dialog">;

export type DetailsProps = import("../src/internal/impl/types.ts").ElementProps<"details">;

export type SummaryProps = import("../src/internal/impl/types.ts").ElementProps<"summary">;

export type HrProps = import("../src/internal/impl/types.ts").ElementProps<"hr">;

export type SectionElementProps = import("../src/internal/impl/types.ts").ElementProps<"section">;

export type DlProps = import("../src/internal/impl/types.ts").ElementProps<"dl">;

export type DtProps = import("../src/internal/impl/types.ts").ElementProps<"dt">;

export type DdProps = import("../src/internal/impl/types.ts").ElementProps<"dd">;

export type Placement = import("../src/internal/impl/native.ts").Placement;

export type PlacementProps = import("../src/internal/impl/native.ts").PlacementProps;

// Dates and times (internal/date.d.rx says how .rx must hold them: never as a source's seed).
export type PlainDate = Temporal.PlainDate;

export type PlainTime = Temporal.PlainTime;

export type PlainYearMonth = Temporal.PlainYearMonth;

export type DateRange = import("../src/internal/impl/date.ts").DateRange;

export type DateConstraints = import("../src/internal/impl/date.ts").DateConstraints;

export type CalendarDay = import("../src/internal/impl/date.ts").CalendarDay;

export type CalendarWeek = import("../src/internal/impl/date.ts").CalendarWeek;

export type CalendarOption = import("../src/internal/impl/date.ts").CalendarOption;

export type WeekdayName = import("../src/internal/impl/date.ts").WeekdayName;

export type DateMove = import("../src/internal/impl/date.ts").DateMove;

export type TimeGranularity = import("../src/internal/impl/date.ts").TimeGranularity;

export type HourCycle = import("../src/internal/impl/date.ts").HourCycle;

export type SegmentKind = import("../src/internal/impl/date.ts").SegmentKind;

export type SegmentValues = import("../src/internal/impl/date.ts").SegmentValues;

export type FieldOptions = import("../src/internal/impl/date.ts").FieldOptions;

export type FieldSegment = import("../src/internal/impl/date.ts").FieldSegment;

export type SegmentEntry = import("../src/internal/impl/date.ts").SegmentEntry;

export type TimeOption = import("../src/internal/impl/date.ts").TimeOption;

// File Upload (internal/file-upload.d.rx).
export type FileRejection = import("../src/internal/impl/file-upload.ts").FileRejection;

export type FileRejectionReason = import("../src/internal/impl/file-upload.ts").FileRejectionReason;

export type FileValidateResult = import("../src/internal/impl/file-upload.ts").FileValidateResult;

// Calendar (a <table role="grid"> and native <select>s).
export type TableProps = import("../src/internal/impl/types.ts").ElementProps<"table">;

export type TableSectionProps = import("../src/internal/impl/types.ts").ElementProps<"tbody">;

export type TableRowProps = import("../src/internal/impl/types.ts").ElementProps<"tr">;

export type TableCellProps = import("../src/internal/impl/types.ts").ElementProps<"td">;

export type TableHeaderCellProps = import("../src/internal/impl/types.ts").ElementProps<"th">;

export type SelectElementProps = import("../src/internal/impl/types.ts").ElementProps<"select">;

export type CanvasProps = import("../src/internal/impl/types.ts").ElementProps<"canvas">;

export type KeyedSegment = import("../src/internal/impl/segmented-field.ts").KeyedSegment;

// Time Range Picker: the range it holds; either end may be missing while it is being chosen.
export type TimeRange = { start: Temporal.PlainTime | undefined; end: Temporal.PlainTime | undefined };

// An item of a list held as data (primitives/): what the list is ordered, searched and selected by.
export type ListItem = import("../src/internal/impl/list-data.ts").ListItem;

// An item of a tree (tree/), and a visible row of one.
export type TreeNode = import("../src/internal/impl/tree.ts").TreeNode;

export type TreeRow = import("../src/internal/impl/tree.ts").TreeRow;

// Image Cropper (functions.js has `cropImage`).
export type ImageCrop = import("../src/internal/impl/crop.ts").ImageCrop;

export type CropHandlePosition = import("../src/internal/impl/image-cropper.ts").CropHandlePosition;

// Chart (internal/chart.d.rx).
export type ChartSeries = import("../src/internal/impl/chart.ts").ChartSeries;

export type ChartScale = import("../src/internal/impl/chart.ts").ChartScale;

export type ChartReading = import("../src/internal/impl/chart.ts").ChartReading;
