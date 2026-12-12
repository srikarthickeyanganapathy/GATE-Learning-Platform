export const freeGuide='GATE CS Free Resourcs.pdf';
export const linkKinds={video:'Videos',playlist:'Playlists',channel:'Channels',practice:'Practice tests',course:'Courses',reading:'Reading & downloads',discussion:'Question discussions',profile:'Profiles',other:'Other links',embedded:'Embedded assets & navigation'} as const;
export type LinkKind=keyof typeof linkKinds;
export type LinkSource={file:string;page?:number;label?:string;section?:string;methods:('text'|'annotation')[];sourceUrl?:string};
export type AuditedLink={url:string;kind:LinkKind;video?:string;playlist?:string;sources:LinkSource[]};
export type AuditedSource={file:string;kind:string;archive?:string;size:number;scan:string;links:number;pages?:number;duplicateOf?:string};
export type AuditStats={files:number;archiveEntries:number;pdfs:number;scannedPages:number;uniqueLinks:number;byKind:Partial<Record<LinkKind,number>>;
 guide:{file:string;pages:number;linkAnnotations:number;unresolvedAnnotations:number;uniqueLinks:number;byKind:Partial<Record<LinkKind,number>>;pagesWithLinks:number[]};
 unavailable:{file:string;error:string}[]};
export type ResourceAudit={stats:AuditStats;sources:AuditedSource[];links:AuditedLink[]};

