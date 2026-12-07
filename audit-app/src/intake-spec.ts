// Shared customer intake contract. Never infer missing architectural facts.
export const documentRequirements=[
{key:'floor_plans',label:'Architectural floor plans',description:'Dimensioned floor plans showing the layout.',essential:true},
{key:'exterior_elevations',label:'Exterior elevations',description:'Facade, roofline, openings and building heights.',essential:true,applies:'Exterior'},
{key:'interior_elevations',label:'Interior elevations and room details',description:'Room dimensions, cabinetry and wall details.',essential:true,applies:'Interior'},
{key:'sections',label:'Building sections and dimensions',description:'Ceiling heights, levels and structural proportions.',essential:false},
{key:'finishes',label:'Materials and finishes schedule',description:'Specified colours, textures, glazing and fixtures.',essential:false},
{key:'site_plan',label:'Site plan and orientation',description:'North point, boundaries and surrounding context.',essential:false},
{key:'landscape',label:'Landscape drawings',description:'Landscaping, hardscape and outdoor features.',essential:false,applies:'Exterior'},
{key:'reference_images',label:'Reference images',description:'Preferred aesthetic and visual character.',essential:false},
{key:'model',label:'Existing CAD or 3D model',description:'DWG, DXF, IFC, SKP, RVT, GLB or other supported model.',essential:false}
] as const;
export type RenderType='Exterior'|'Interior';
export type DocumentStatus='uploaded'|'not_available'|'not_applicable';
export type IntakeDocument={category:string;status:DocumentStatus;files:{id:string;name:string;size:number;mimeType:string}[]};
export type IntakeManifest={schemaVersion:1;projectReference:string;product:'architectural_render';projectName:string;renderType:RenderType;projectAddress:string;viewingAngle:string;lighting:string;aspectRatio:string;instructions:string;documents:IntakeDocument[];rightsConfirmed:boolean;scopeStatus:'pending_review';paymentStatus:'unverified';productionStatus:'blocked_pending_review'};
