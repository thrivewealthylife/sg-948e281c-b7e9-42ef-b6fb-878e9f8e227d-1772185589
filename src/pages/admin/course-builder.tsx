import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { courseService, type Course, type ModuleWithLessons, type CourseLesson } from "@/services/courseService";
import { pillarsService } from "@/services/pillarsService";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Plus, 
  Edit, 
  Trash2, 
  Save, 
  GripVertical, 
  BookOpen, 
  Video, 
  FileText,
  Lock,
  Unlock,
  ChevronDown,
  ChevronRight,
  Eye,
  Loader2,
  AlertCircle,
  PlayCircle
} from "lucide-react";
import { useRouter } from "next/router";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { RichTextEditor } from "@/components/RichTextEditor";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverlay,
  DragStartEvent
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// Sortable Course Card Component
function SortableCourseCard({ 
  course, 
  isSelected, 
  onSelect, 
  onEdit, 
  onDelete 
}: { 
  course: Course;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: course.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={cn(
        "cursor-pointer transition-all hover:shadow-lg",
        isSelected && "ring-2 ring-brand-primary"
      )}
      onClick={onSelect}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div 
            className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold truncate">{course.title}</h3>
            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
              {course.description}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant={course.is_published ? "default" : "outline"}>
                {course.is_published ? "Published" : "Draft"}
              </Badge>
            </div>
          </div>
          <div className="flex gap-1">
            <Button
              size="icon"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
            >
              <Edit className="w-4 h-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
            >
              <Trash2 className="w-4 h-4 text-destructive" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Sortable Module Component
function SortableModule({
  mod,
  moduleIndex,
  isExpanded,
  onToggleExpand,
  onEdit,
  onDelete,
  onAddLesson,
  onEditLesson,
  onDeleteLesson,
  onToggleLessonLock
}: {
  mod: ModuleWithLessons;
  moduleIndex: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddLesson: () => void;
  onEditLesson: (lesson: CourseLesson) => void;
  onDeleteLesson: (lessonId: string) => void;
  onToggleLessonLock: (lesson: CourseLesson) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: mod.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleLessonDragStart = (event: DragStartEvent) => {
    setActiveLessonId(event.active.id as string);
  };

  const handleLessonDragEnd = async (event: DragEndEvent) => {
    setActiveLessonId(null);
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const lessons = mod.lessons || [];
      const oldIndex = lessons.findIndex((l) => l.id === active.id);
      const newIndex = lessons.findIndex((l) => l.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        const reorderedLessons = arrayMove(lessons, oldIndex, newIndex);
        
        try {
          await Promise.all(
            reorderedLessons.map((lesson, index) =>
              courseService.updateLesson(lesson.id, { order_index: index })
            )
          );
          
          window.location.reload();
        } catch (error) {
          console.error("Failed to reorder lessons:", error);
        }
      }
    }
  };

  const activeLesson = mod.lessons?.find(l => l.id === activeLessonId);

  return (
    <Card ref={setNodeRef} style={style} className="border-2">
      <CardContent className="p-0">
        {/* Module Header */}
        <div className="p-4 bg-muted/50 flex items-center justify-between border-b">
          <div className="flex items-center gap-3 flex-1">
            <div 
              className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded"
              {...attributes}
              {...listeners}
            >
              <GripVertical className="w-5 h-5 text-muted-foreground" />
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={onToggleExpand}
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </Button>
            <div className="flex-1">
              <h4 className="font-semibold">
                Module {moduleIndex + 1}: {mod.title}
              </h4>
              {mod.description && (
                <p className="text-sm text-muted-foreground mt-1">
                  {mod.description}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">
              {mod.lessons?.length || 0} lessons
            </Badge>
            <Button
              size="sm"
              className="gap-2"
              onClick={onAddLesson}
            >
              <Plus className="w-4 h-4" />
              Add Lesson
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={onEdit}
            >
              <Edit className="w-4 h-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={onDelete}
            >
              <Trash2 className="w-4 h-4 text-destructive" />
            </Button>
          </div>
        </div>

        {/* Lessons with Drag and Drop */}
        {isExpanded && (
          <div className="p-4">
            {(mod.lessons || []).length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <PlayCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm mb-3">No lessons yet in this module</p>
                <Button
                  size="sm"
                  className="gap-2"
                  onClick={onAddLesson}
                >
                  <Plus className="w-3 h-3" />
                  Add First Lesson
                </Button>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleLessonDragStart}
                onDragEnd={handleLessonDragEnd}
              >
                <SortableContext
                  items={(mod.lessons || []).map(l => l.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-2">
                    {(mod.lessons || []).map((lesson, lessonIndex) => (
                      <SortableLesson
                        key={lesson.id}
                        lesson={lesson}
                        lessonIndex={lessonIndex}
                        onEdit={() => onEditLesson(lesson)}
                        onDelete={() => onDeleteLesson(lesson.id)}
                        onToggleLock={() => onToggleLessonLock(lesson)}
                      />
                    ))}
                  </div>
                </SortableContext>
                <DragOverlay>
                  {activeLesson ? (
                    <div className="bg-background border-2 border-brand-primary rounded-lg p-4 shadow-lg">
                      <div className="flex items-center gap-2">
                        <PlayCircle className="w-4 h-4 text-brand-primary" />
                        <span className="font-medium">{activeLesson.title}</span>
                      </div>
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Sortable Lesson Component
function SortableLesson({
  lesson,
  lessonIndex,
  onEdit,
  onDelete,
  onToggleLock
}: {
  lesson: CourseLesson;
  lessonIndex: number;
  onEdit: () => void;
  onDelete: () => void;
  onToggleLock: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: lesson.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="border rounded-lg p-4 hover:bg-muted/30 transition-colors bg-background"
    >
      <div className="flex items-center gap-3">
        <div 
          className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <PlayCircle className="w-4 h-4 text-brand-primary" />
            <span className="font-medium">
              Lesson {lessonIndex + 1}: {lesson.title}
            </span>
            {lesson.is_locked && (
              <Lock className="w-3 h-3 text-muted-foreground" />
            )}
          </div>
          {lesson.description && (
            <p className="text-sm text-muted-foreground mt-1 ml-6">
              {lesson.description}
            </p>
          )}
          <div className="flex items-center gap-3 mt-2 ml-6">
            {(lesson.duration_minutes || 0) > 0 && (
              <Badge variant="outline" className="text-xs">
                {lesson.duration_minutes} min
              </Badge>
            )}
            {lesson.video_url && (
              <Badge variant="outline" className="text-xs">
                <Video className="w-3 h-3 mr-1" />
                Video
              </Badge>
            )}
            {lesson.journal_prompt && (
              <Badge variant="outline" className="text-xs">
                <FileText className="w-3 h-3 mr-1" />
                Journal
              </Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/lessons/${lesson.id}`}>
            <Button size="sm" variant="outline" className="gap-2">
              <Eye className="w-3 h-3" />
              Preview
            </Button>
          </Link>
          <Button
            size="icon"
            variant="ghost"
            onClick={onToggleLock}
            title={lesson.is_locked ? "Unlock lesson" : "Lock lesson"}
          >
            {lesson.is_locked ? (
              <Lock className="w-4 h-4" />
            ) : (
              <Unlock className="w-4 h-4" />
            )}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={onEdit}
          >
            <Edit className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={onDelete}
          >
            <Trash2 className="w-4 h-4 text-destructive" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function CourseBuilderPage() {
  const { user, profile, loading: authLoading, isAuthenticated } = useUniversalAuth();
  const { toast } = useToast();
  const router = useRouter();
  
  const [courses, setCourses] = useState<Course[]>([]);
  const [pillars, setPillars] = useState<any[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<ModuleWithLessons[]>([]);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  
  // Form states
  const [showCourseDialog, setShowCourseDialog] = useState(false);
  const [showModuleDialog, setShowModuleDialog] = useState(false);
  const [showLessonDialog, setShowLessonDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [selectedModuleId, setSelectedModuleId] = useState<string>("");
  
  const [courseForm, setCourseForm] = useState<{
    title: string;
    description: string;
    pillar_id: string;
    cover_image: string;
    is_published: boolean;
  }>({
    title: "",
    description: "",
    pillar_id: "",
    cover_image: "",
    is_published: false
  });
  
  const [moduleForm, setModuleForm] = useState({
    title: "",
    description: "",
    order_index: 0
  });
  
  const [lessonForm, setLessonForm] = useState<{
    title: string;
    description: string;
    video_url: string;
    cover_image: string;
    duration_minutes: number;
    content: string;
    journal_prompt: string;
    order_index: number;
    is_locked: boolean;
  }>({
    title: "",
    description: "",
    video_url: "",
    cover_image: "",
    duration_minutes: 0,
    content: "",
    journal_prompt: "",
    order_index: 0,
    is_locked: false
  });

  // Drag and Drop State
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);

  // Drag and Drop Sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Autosave & restore for dialogs and forms
  useEffect(() => {
    try {
      const raw = localStorage.getItem("cb:autosave");
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved?.courseForm) setCourseForm((prev) => ({ ...prev, ...saved.courseForm }));
        if (saved?.moduleForm) setModuleForm((prev) => ({ ...prev, ...saved.moduleForm }));
        if (saved?.lessonForm) setLessonForm((prev) => ({ ...prev, ...saved.lessonForm }));
        if (typeof saved?.selectedModuleId === "string") setSelectedModuleId(saved.selectedModuleId);
        if (saved?.openDialog === "course") setShowCourseDialog(true);
        if (saved?.openDialog === "module") setShowModuleDialog(true);
        if (saved?.openDialog === "lesson") setShowLessonDialog(true);
      }
    } catch {
      // ignore restore errors
    }
  }, []);

  useEffect(() => {
    const payload = {
      courseForm,
      moduleForm,
      lessonForm,
      selectedModuleId,
      openDialog: showCourseDialog ? "course" : showModuleDialog ? "module" : showLessonDialog ? "lesson" : null
    };
    try {
      localStorage.setItem("cb:autosave", JSON.stringify(payload));
    } catch {
      // ignore save errors
    }
  }, [courseForm, moduleForm, lessonForm, selectedModuleId, showCourseDialog, showModuleDialog, showLessonDialog]);

  useEffect(() => {
    const hasUnsaved = showCourseDialog || showModuleDialog || showLessonDialog;
    const handler = (e: BeforeUnloadEvent) => {
      if (hasUnsaved) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [showCourseDialog, showModuleDialog, showLessonDialog]);

  // Course Drag Handlers
  const handleCourseDragStart = (event: DragStartEvent) => {
    setActiveCourseId(event.active.id as string);
  };

  const handleCourseDragEnd = async (event: DragEndEvent) => {
    setActiveCourseId(null);
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = courses.findIndex((c) => c.id === active.id);
      const newIndex = courses.findIndex((c) => c.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        const reorderedCourses = arrayMove(courses, oldIndex, newIndex);
        setCourses(reorderedCourses);

        try {
          await Promise.all(
            reorderedCourses.map((course, index) =>
              courseService.updateCourse(course.id, { order_index: index })
            )
          );
        } catch (error) {
          console.error("Failed to reorder courses:", error);
          await loadData();
        }
      }
    }
  };

  // Module Drag Handlers
  const handleModuleDragStart = (event: DragStartEvent) => {
    setActiveModuleId(event.active.id as string);
  };

  const handleModuleDragEnd = async (event: DragEndEvent) => {
    setActiveModuleId(null);
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = modules.findIndex((m) => m.id === active.id);
      const newIndex = modules.findIndex((m) => m.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        const reorderedModules = arrayMove(modules, oldIndex, newIndex);
        setModules(reorderedModules);

        try {
          await Promise.all(
            reorderedModules.map((mod, index) =>
              courseService.updateModule(mod.id, { order_index: index })
            )
          );
        } catch (error) {
          console.error("Failed to reorder modules:", error);
          if (selectedCourse) {
            await handleSelectCourse(selectedCourse);
          }
        }
      }
    }
  };

  // Accept admin-like roles
  const isAdminRole = (role?: string | null) => {
    const r = (role || "").toString().trim().toLowerCase();
    return ["admin", "owner", "superadmin"].includes(r);
  };

  useEffect(() => {
    let mounted = true;
    let timeoutId: NodeJS.Timeout;

    const initializePage = async () => {
      console.log('[CourseBuilder] Initialization started', {
        isLoading: authLoading,
        isAuthenticated,
        hasProfile: !!profile,
        role: profile?.role,
        initialized
      });

      if (authLoading) {
        console.log('[CourseBuilder] Auth still loading...');
        return;
      }

      if (!isAuthenticated) {
        console.log("[CourseBuilder] Not authenticated; letting ProtectedRoute handle");
        return;
      }

      if (!profile) {
        console.log("[CourseBuilder] Profile not loaded yet, waiting...");
        timeoutId = setTimeout(async () => {
          if (mounted && !initialized) {
            console.warn("[CourseBuilder] Profile load timeout - proceeding without role check");
            setInitialized(true);
            try {
              await loadData();
            } catch (e) {
              console.error("[CourseBuilder] Fallback load error:", e);
              toast({
                title: "Error",
                description: "Failed to load course data. Please refresh.",
                variant: "destructive"
              });
            } finally {
              setLoading(false);
            }
          }
        }, 3000);
        return;
      }

      if (!isAdminRole(profile.role)) {
        console.log('[CourseBuilder] Access denied - insufficient role', { role: profile.role });
        setAccessDenied(true);
        setLoading(false);
        toast({
          title: "Access Denied",
          description: "You don't have permission to access the Course Builder.",
          variant: "destructive"
        });
        return;
      }

      if (initialized) {
        console.log('[CourseBuilder] Already initialized');
        return;
      }

      console.log('[CourseBuilder] All checks passed, loading data...');
      setInitialized(true);
      
      try {
        await loadData();
        console.log('[CourseBuilder] Data loaded successfully');
      } catch (error) {
        console.error('[CourseBuilder] Error loading data:', error);
        if (mounted) {
          toast({
            title: "Error",
            description: "Failed to load course data",
            variant: "destructive"
          });
          setLoading(false);
        }
      }
    };

    initializePage();

    return () => {
      mounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [authLoading, isAuthenticated, profile, initialized, router, toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      console.log('[CourseBuilder] Fetching courses and pillars...');
      
      const [coursesData, pillarsData] = await Promise.all([
        courseService.getAllCourses(),
        pillarsService.getAllPillars()
      ]);
      
      console.log('[CourseBuilder] Loaded:', {
        coursesCount: coursesData.length,
        pillarsCount: pillarsData.length
      });
      
      setCourses(coursesData);
      setPillars(pillarsData);
      
      if (coursesData.length > 0 && !selectedCourse) {
        await handleSelectCourse(coursesData[0]);
      }
    } catch (error) {
      console.error("[CourseBuilder] Failed to load data:", error);
      toast({
        title: "Error",
        description: "Failed to load course data",
        variant: "destructive"
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCourse = async (course: Course) => {
    setSelectedCourse(course);
    try {
      const modulesData = await courseService.getCourseModules(course.id);
      setModules(modulesData);
      setExpandedModules(new Set(modulesData.map(m => m.id)));
    } catch (error) {
      console.error("Failed to load modules:", error);
      toast({
        title: "Error",
        description: "Failed to load course modules",
        variant: "destructive"
      });
    }
  };

  const toggleModuleExpand = (moduleId: string) => {
    const newSet = new Set(expandedModules);
    if (newSet.has(moduleId)) {
      newSet.delete(moduleId);
    } else {
      newSet.add(moduleId);
    }
    setExpandedModules(newSet);
  };

  // Course CRUD
  const handleSaveCourse = async () => {
    try {
      setSaving(true);
      if (editingItem) {
        await courseService.updateCourse(editingItem.id, courseForm);
        toast({ title: "Course updated successfully" });
      } else {
        const newCourse = await courseService.createCourse(courseForm);
        toast({ title: "Course created successfully" });
        setSelectedCourse(newCourse);
      }
      setShowCourseDialog(false);
      resetCourseForm();
      await loadData();
    } catch (error) {
      console.error("Failed to save course:", error);
      toast({
        title: "Error",
        description: "Failed to save course",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (!confirm("Are you sure? This will delete all modules and lessons in this course.")) return;
    
    try {
      await courseService.deleteCourse(courseId);
      toast({ title: "Course deleted successfully" });
      setSelectedCourse(null);
      setModules([]);
      await loadData();
    } catch (error) {
      console.error("Failed to delete course:", error);
      toast({
        title: "Error",
        description: "Failed to delete course",
        variant: "destructive"
      });
    }
  };

  // Module CRUD
  const handleSaveModule = async () => {
    if (!selectedCourse) return;
    
    try {
      setSaving(true);
      if (editingItem) {
        await courseService.updateModule(editingItem.id, moduleForm);
        toast({ title: "Module updated successfully" });
      } else {
        await courseService.createModule({
          ...moduleForm,
          course_id: selectedCourse.id
        });
        toast({ title: "Module created successfully" });
      }
      setShowModuleDialog(false);
      resetModuleForm();
      await handleSelectCourse(selectedCourse);
    } catch (error) {
      console.error("Failed to save module:", error);
      toast({
        title: "Error",
        description: "Failed to save module",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteModule = async (moduleId: string) => {
    if (!confirm("Are you sure? This will delete all lessons in this module.")) return;
    
    try {
      await courseService.deleteModule(moduleId);
      toast({ title: "Module deleted successfully" });
      if (selectedCourse) {
        await handleSelectCourse(selectedCourse);
      }
    } catch (error) {
      console.error("Failed to delete module:", error);
      toast({
        title: "Error",
        description: "Failed to delete module",
        variant: "destructive"
      });
    }
  };

  // Lesson CRUD
  const handleSaveLesson = async () => {
    if (!selectedModuleId) {
      toast({
        title: "Error",
        description: "Please select a module",
        variant: "destructive"
      });
      return;
    }
    
    try {
      setSaving(true);
      if (editingItem) {
        await courseService.updateLesson(editingItem.id, lessonForm);
        toast({ title: "Lesson updated successfully" });
      } else {
        await courseService.createLesson({
          ...lessonForm,
          module_id: selectedModuleId
        });
        toast({ title: "Lesson created successfully" });
      }
      setShowLessonDialog(false);
      resetLessonForm();
      if (selectedCourse) {
        await handleSelectCourse(selectedCourse);
      }
    } catch (error) {
      console.error("Failed to save lesson:", error);
      toast({
        title: "Error",
        description: "Failed to save lesson",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!confirm("Are you sure you want to delete this lesson?")) return;
    
    try {
      await courseService.deleteLesson(lessonId);
      toast({ title: "Lesson deleted successfully" });
      if (selectedCourse) {
        await handleSelectCourse(selectedCourse);
      }
    } catch (error) {
      console.error("Failed to delete lesson:", error);
      toast({
        title: "Error",
        description: "Failed to delete lesson",
        variant: "destructive"
      });
    }
  };

  const handleToggleLessonLock = async (lesson: CourseLesson) => {
    try {
      await courseService.updateLesson(lesson.id, {
        is_locked: !lesson.is_locked
      });
      toast({ 
        title: lesson.is_locked ? "Lesson unlocked" : "Lesson locked"
      });
      if (selectedCourse) {
        await handleSelectCourse(selectedCourse);
      }
    } catch (error) {
      console.error("Failed to toggle lesson lock:", error);
      toast({
        title: "Error",
        description: "Failed to update lesson",
        variant: "destructive"
      });
    }
  };

  // Form reset functions
  const resetCourseForm = () => {
    setCourseForm({
      title: "",
      description: "",
      pillar_id: "",
      cover_image: "",
      is_published: false
    });
    setEditingItem(null);
  };

  const resetModuleForm = () => {
    setModuleForm({
      title: "",
      description: "",
      order_index: modules.length
    });
    setEditingItem(null);
  };

  const resetLessonForm = () => {
    setLessonForm({
      title: "",
      description: "",
      video_url: "",
      cover_image: "",
      duration_minutes: 0,
      content: "",
      journal_prompt: "",
      order_index: 0,
      is_locked: false
    });
    setEditingItem(null);
    setSelectedModuleId("");
  };

  // Edit handlers
  const handleEditCourse = (course: Course) => {
    setEditingItem(course);
    setCourseForm({
      title: course.title,
      description: course.description || "",
      pillar_id: course.pillar_id || "",
      cover_image: course.cover_image || "",
      is_published: course.is_published ?? false
    });
    setShowCourseDialog(true);
  };

  const handleEditModule = (mod: ModuleWithLessons) => {
    setEditingItem(mod);
    setModuleForm({
      title: mod.title,
      description: mod.description || "",
      order_index: mod.order_index
    });
    setShowModuleDialog(true);
  };

  const handleEditLesson = (lesson: CourseLesson) => {
    setEditingItem(lesson);
    setSelectedModuleId(lesson.module_id);
    setLessonForm({
      title: lesson.title,
      description: lesson.description || "",
      video_url: lesson.video_url || "",
      cover_image: lesson.cover_image || "",
      duration_minutes: lesson.duration_minutes || 0,
      content: lesson.content || "",
      journal_prompt: lesson.journal_prompt || "",
      order_index: lesson.order_index,
      is_locked: lesson.is_locked ?? false
    });
    setShowLessonDialog(true);
  };

  const handleAddLesson = (moduleId: string) => {
    const mod = modules.find(m => m.id === moduleId);
    if (mod) {
      resetLessonForm();
      setSelectedModuleId(moduleId);
      setLessonForm(prev => ({
        ...prev,
        order_index: (mod.lessons?.length || 0)
      }));
      setShowLessonDialog(true);
    }
  };

  if (accessDenied) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Card className="max-w-md">
            <CardContent className="p-8 text-center space-y-4">
              <AlertCircle className="w-12 h-12 mx-auto text-destructive" />
              <div>
                <h2 className="text-xl font-bold mb-2">Access Denied</h2>
                <p className="text-muted-foreground">
                  You don't have permission to access the Course Builder.
                </p>
              </div>
              <Button onClick={() => router.push("/")} className="w-full">
                Return to Dashboard
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <Loader2 className="w-8 h-8 animate-spin text-brand-primary mx-auto" />
            <p className="text-muted-foreground">Loading Course Builder...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  const selectedMod = selectedModuleId ? modules.find(m => m.id === selectedModuleId) : null;

  return (
    <AppLayout>
      <div className="container mx-auto py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <BookOpen className="w-8 h-8 text-brand-primary" />
              Course Builder
            </h1>
            <p className="text-muted-foreground mt-1">
              Create and manage comprehensive learning experiences
            </p>
          </div>
          <Button onClick={() => {
            resetCourseForm();
            setShowCourseDialog(true);
          }} className="gap-2">
            <Plus className="w-4 h-4" />
            New Course
          </Button>
        </div>

        {/* Course Selector */}
        {courses.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <GripVertical className="w-4 h-4 text-muted-foreground" />
                Select Course (Drag to Reorder)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleCourseDragStart}
                onDragEnd={handleCourseDragEnd}
              >
                <SortableContext
                  items={courses.map(c => c.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {courses.map(course => (
                      <SortableCourseCard
                        key={course.id}
                        course={course}
                        isSelected={selectedCourse?.id === course.id}
                        onSelect={() => handleSelectCourse(course)}
                        onEdit={() => handleEditCourse(course)}
                        onDelete={() => handleDeleteCourse(course.id)}
                      />
                    ))}
                  </div>
                </SortableContext>
                <DragOverlay>
                  {activeCourseId ? (
                    <div className="bg-background border-2 border-brand-primary rounded-lg p-4 shadow-lg">
                      <h3 className="font-semibold">
                        {courses.find(c => c.id === activeCourseId)?.title}
                      </h3>
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            </CardContent>
          </Card>
        )}

        {/* Course Structure */}
        {selectedCourse && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{selectedCourse.title}</CardTitle>
                  <CardDescription className="mt-1">
                    Manage modules and lessons
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Link href={`/pillars/${(pillars.find((p: any) => p.id === selectedCourse.pillar_id)?.slug) || selectedCourse.pillar_id}?preview=1`}>
                    <Button variant="outline" size="sm" className="gap-2">
                      <Eye className="w-4 h-4" />
                      Preview
                    </Button>
                  </Link>
                  <Button onClick={() => {
                    resetModuleForm();
                    setShowModuleDialog(true);
                  }} className="gap-2">
                    <Plus className="w-4 h-4" />
                    Add Module
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {modules.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No modules yet. Add your first module to get started!</p>
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragStart={handleModuleDragStart}
                  onDragEnd={handleModuleDragEnd}
                >
                  <SortableContext
                    items={modules.map(m => m.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-4">
                      {modules.map((mod, moduleIndex) => (
                        <SortableModule
                          key={mod.id}
                          mod={mod}
                          moduleIndex={moduleIndex}
                          isExpanded={expandedModules.has(mod.id)}
                          onToggleExpand={() => toggleModuleExpand(mod.id)}
                          onEdit={() => handleEditModule(mod)}
                          onDelete={() => handleDeleteModule(mod.id)}
                          onAddLesson={() => handleAddLesson(mod.id)}
                          onEditLesson={handleEditLesson}
                          onDeleteLesson={handleDeleteLesson}
                          onToggleLessonLock={handleToggleLessonLock}
                        />
                      ))}
                    </div>
                  </SortableContext>
                  <DragOverlay>
                    {activeModuleId ? (
                      <div className="bg-background border-2 border-brand-primary rounded-lg p-4 shadow-lg">
                        <h4 className="font-semibold">
                          {modules.find(m => m.id === activeModuleId)?.title}
                        </h4>
                      </div>
                    ) : null}
                  </DragOverlay>
                </DndContext>
              )}
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {courses.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <BookOpen className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-semibold mb-2">No courses yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first course to start building immersive learning experiences
              </p>
              <Button onClick={() => {
                resetCourseForm();
                setShowCourseDialog(true);
              }} className="gap-2">
                <Plus className="w-4 h-4" />
                Create First Course
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Course Dialog */}
        <Dialog open={showCourseDialog} onOpenChange={setShowCourseDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingItem ? "Edit Course" : "Create New Course"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="course-title">Course Title *</Label>
                <Input
                  id="course-title"
                  value={courseForm.title}
                  onChange={e => setCourseForm({...courseForm, title: e.target.value})}
                  placeholder="e.g., Master Your Mind Mastery"
                />
              </div>
              <div>
                <Label htmlFor="course-description">Description</Label>
                <RichTextEditor
                  content={courseForm.description}
                  onChange={(content) => setCourseForm({...courseForm, description: content})}
                  placeholder="Describe what students will learn..."
                  minHeight="150px"
                />
              </div>
              <div>
                <Label htmlFor="course-pillar">Associated Pillar</Label>
                <Select
                  value={courseForm.pillar_id}
                  onValueChange={v => setCourseForm({...courseForm, pillar_id: v})}
                >
                  <SelectTrigger id="course-pillar">
                    <SelectValue placeholder="Select a pillar..." />
                  </SelectTrigger>
                  <SelectContent>
                    {pillars.map(pillar => (
                      <SelectItem key={pillar.id} value={pillar.id}>
                        {pillar.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="course-cover">Cover Image URL</Label>
                <Input
                  id="course-cover"
                  value={courseForm.cover_image}
                  onChange={e => setCourseForm({...courseForm, cover_image: e.target.value})}
                  placeholder="https://..."
                />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="course-published"
                  checked={courseForm.is_published}
                  onCheckedChange={(checked) =>
                    setCourseForm({ ...courseForm, is_published: checked === true })
                  }
                />
                <Label htmlFor="course-published" className="cursor-pointer">
                  Publish course (visible to students)
                </Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCourseDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveCourse} disabled={saving || !courseForm.title}>
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Course
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Module Dialog */}
        <Dialog open={showModuleDialog} onOpenChange={setShowModuleDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingItem ? "Edit Module" : "Create New Module"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="module-title">Module Title *</Label>
                <Input
                  id="module-title"
                  value={moduleForm.title}
                  onChange={e => setModuleForm({...moduleForm, title: e.target.value})}
                  placeholder="e.g., Week 1: Foundation"
                />
              </div>
              <div>
                <Label htmlFor="module-description">Description</Label>
                <RichTextEditor
                  content={moduleForm.description}
                  onChange={(content) => setModuleForm({...moduleForm, description: content})}
                  placeholder="What will students learn in this module?"
                  minHeight="120px"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowModuleDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveModule} disabled={saving || !moduleForm.title}>
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Module
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Lesson Dialog - ENHANCED */}
        <Dialog open={showLessonDialog} onOpenChange={setShowLessonDialog}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <PlayCircle className="w-5 h-5 text-brand-primary" />
                {editingItem ? "Edit Lesson" : "Create New Lesson"}
              </DialogTitle>
              {selectedMod && (
                <p className="text-sm text-muted-foreground mt-2">
                  Adding to: <span className="font-semibold">{selectedMod.title}</span>
                </p>
              )}
            </DialogHeader>
            <div className="space-y-6">
              {!editingItem && (
                <div>
                  <Label htmlFor="lesson-module">Module *</Label>
                  <Select
                    value={selectedModuleId}
                    onValueChange={setSelectedModuleId}
                  >
                    <SelectTrigger id="lesson-module">
                      <SelectValue placeholder="Select a module..." />
                    </SelectTrigger>
                    <SelectContent>
                      {modules.map(mod => (
                        <SelectItem key={mod.id} value={mod.id}>
                          {mod.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              
              {/* Basic Info Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-foreground">Basic Information</h4>
                <div>
                  <Label htmlFor="lesson-title">Lesson Title *</Label>
                  <Input
                    id="lesson-title"
                    value={lessonForm.title}
                    onChange={e => setLessonForm({...lessonForm, title: e.target.value})}
                    placeholder="e.g., Introduction to Mindfulness"
                  />
                </div>
                <div>
                  <Label htmlFor="lesson-description">Short Description</Label>
                  <RichTextEditor
                    content={lessonForm.description}
                    onChange={(content) => setLessonForm({...lessonForm, description: content})}
                    placeholder="Brief overview that appears in the lesson list..."
                    minHeight="100px"
                  />
                </div>
              </div>

              {/* Media Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Video className="w-4 h-4" />
                  Media & Assets
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="lesson-video">Video URL</Label>
                    <Input
                      id="lesson-video"
                      value={lessonForm.video_url}
                      onChange={e => setLessonForm({...lessonForm, video_url: e.target.value})}
                      placeholder="https://..."
                    />
                    <p className="text-xs text-muted-foreground mt-1">Direct link to MP4 or video file</p>
                  </div>
                  <div>
                    <Label htmlFor="lesson-duration">Duration (minutes)</Label>
                    <Input
                      id="lesson-duration"
                      type="number"
                      value={lessonForm.duration_minutes}
                      onChange={e => setLessonForm({...lessonForm, duration_minutes: parseInt(e.target.value) || 0})}
                      placeholder="15"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="lesson-cover">Cover Image URL</Label>
                  <Input
                    id="lesson-cover"
                    value={lessonForm.cover_image}
                    onChange={e => setLessonForm({...lessonForm, cover_image: e.target.value})}
                    placeholder="https://..."
                  />
                  <p className="text-xs text-muted-foreground mt-1">Thumbnail/poster image for the lesson</p>
                </div>
              </div>

              {/* Content Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Lesson Content
                </h4>
                <div>
                  <Label htmlFor="lesson-content">Detailed Content</Label>
                  <RichTextEditor
                    content={lessonForm.content}
                    onChange={(content) => setLessonForm({...lessonForm, content: content})}
                    placeholder="Full lesson content that appears on the lesson page. Explain concepts, provide guidance, and set context for the video..."
                    minHeight="250px"
                  />
                  <p className="text-xs text-muted-foreground mt-1">This appears in the "Lesson Overview" tab</p>
                </div>
                <div>
                  <Label htmlFor="lesson-journal">Journal Prompt (Optional)</Label>
                  <RichTextEditor
                    content={lessonForm.journal_prompt}
                    onChange={(content) => setLessonForm({...lessonForm, journal_prompt: content})}
                    placeholder="Ask a reflective question for students to journal about..."
                    minHeight="120px"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Encourages reflection after the lesson</p>
                </div>
              </div>

              {/* Settings Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-foreground">Lesson Settings</h4>
                <div className="flex items-center space-x-2 p-4 border rounded-lg">
                  <Checkbox
                    id="lesson-locked"
                    checked={lessonForm.is_locked}
                    onCheckedChange={(checked) =>
                      setLessonForm({ ...lessonForm, is_locked: checked === true })
                    }
                  />
                  <div className="flex-1">
                    <Label htmlFor="lesson-locked" className="cursor-pointer font-medium">
                      Lock this lesson
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Students must complete previous lessons before accessing this one
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setShowLessonDialog(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSaveLesson} 
                disabled={saving || !lessonForm.title || !selectedModuleId}
                className="gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    {editingItem ? "Update Lesson" : "Create Lesson"}
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}

export default function ProtectedCourseBuilderPage() {
  return (
    <ProtectedRoute>
      <CourseBuilderPage />
    </ProtectedRoute>
  );
}
