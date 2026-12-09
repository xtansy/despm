INSERT INTO qualifications (id, code, name) VALUES
  (1, 'SURVEY', 'Замеры и формирование ТЗ'),
  (2, 'DESIGN', 'Конструирование мебели'),
  (3, 'CAD3D', '3D-моделирование'),
  (4, 'TECH', 'Технологическое проектирование'),
  (5, 'NORM', 'Нормоконтроль'),
  (6, 'LEAD', 'Согласование и руководство');

INSERT INTO employees (id, name, position, capacity_hours_week) VALUES
  (1, 'Соколов А. В.', 'Ведущий конструктор', 40),
  (2, 'Миронова Е. Д.', 'Конструктор', 40),
  (3, 'Громов К. И.', 'Конструктор', 40),
  (4, 'Белова Н. С.', 'Технолог', 40),
  (5, 'Левин Д. А.', 'Технолог', 32),
  (6, 'Орлова Т. П.', 'Нормоконтролёр', 20);

INSERT INTO employee_qualifications (employee_id, qualification_id) VALUES
  (1, 1), (1, 2), (1, 3), (1, 6),
  (2, 1), (2, 2), (2, 3),
  (3, 2), (3, 3),
  (4, 4),
  (5, 4),
  (6, 5);

INSERT INTO procedure_templates (id, code, name, qualification_id, default_hours, result) VALUES
  (1, 'SURVEY', 'Замеры и техническое задание', 1, 8, 'Утверждено ТЗ с размерами проёма'),
  (2, 'SKETCH', 'Эскиз и компоновка', 2, 16, 'Выбрана компоновочная схема'),
  (3, 'MODEL3D', '3D-модель', 3, 32, 'Утверждена 3D-модель изделия'),
  (4, 'BOM', 'Спецификация и подбор фурнитуры', 2, 12, 'Утверждена спецификация и фурнитура'),
  (5, 'CUTTING', 'Карта раскроя', 4, 16, 'Утверждена схема раскроя плитных материалов'),
  (6, 'DRAWINGS', 'Сборочные чертежи', 2, 24, 'Выпущен комплект сборочных чертежей'),
  (7, 'NORMCONTROL', 'Нормоконтроль', 5, 8, 'Документация соответствует ЕСКД'),
  (8, 'APPROVAL', 'Согласование с заказчиком', 6, 6, 'Получено согласие заказчика'),
  (9, 'RELEASE', 'Выдача в производство', 4, 4, 'Комплект передан в производство');

INSERT INTO projects (id, name, product, deadline) VALUES
  (1, 'Шкаф-купе «Модерн»', '2400×2200×600, 3 двери', date('now', '+30 days')),
  (2, 'Шкаф-купе «Лофт»', '1800×2400×450, 2 двери', date('now', '+36 days'));

INSERT INTO tasks (id, project_id, template_id, name, qualification_id, assignee_id, status, estimate_hours, progress, start_date, due_date, updated_at, return_count, reschedule_count) VALUES
  (1, 1, 1, 'Замеры и техническое задание', 1, 2, 'done', 8, 100, date('now', '-21 days'), date('now', '-17 days'), date('now', '-17 days'), 0, 0),
  (2, 1, 2, 'Эскиз и компоновка', 2, 1, 'done', 16, 100, date('now', '-17 days'), date('now', '-10 days'), date('now', '-10 days'), 0, 0),
  (3, 1, 3, '3D-модель', 3, 3, 'in_progress', 48, 50, date('now', '-10 days'), date('now', '-2 days'), date('now', '-5 days'), 0, 3),
  (4, 1, 4, 'Спецификация и подбор фурнитуры', 2, 2, 'in_progress', 12, 30, date('now', '-3 days'), date('now', '+2 days'), date('now', '-1 days'), 0, 0),
  (5, 1, 5, 'Карта раскроя', 4, NULL, 'todo', 16, 0, date('now', '+3 days'), date('now', '+8 days'), date('now', '-1 days'), 0, 0),
  (6, 1, 6, 'Сборочные чертежи', 2, 3, 'todo', 40, 0, date('now', '+3 days'), date('now', '+12 days'), date('now', '-1 days'), 0, 0),
  (7, 1, 7, 'Нормоконтроль', 5, 6, 'todo', 8, 0, date('now', '+12 days'), date('now', '+15 days'), date('now', '-1 days'), 0, 0),
  (8, 1, 8, 'Согласование с заказчиком', 6, 1, 'todo', 6, 0, date('now', '+15 days'), date('now', '+20 days'), date('now', '-1 days'), 0, 0),
  (9, 1, 9, 'Выдача в производство', 4, NULL, 'todo', 4, 0, date('now', '+20 days'), date('now', '+24 days'), date('now', '-1 days'), 0, 0),
  (10, 2, 1, 'Замеры и техническое задание', 1, 2, 'done', 8, 100, date('now', '-12 days'), date('now', '-8 days'), date('now', '-8 days'), 0, 0),
  (11, 2, 2, 'Эскиз и компоновка', 2, 2, 'review', 16, 90, date('now', '-8 days'), date('now', '+3 days'), date('now', '-1 days'), 2, 1),
  (12, 2, 3, '3D-модель', 3, 3, 'todo', 48, 0, date('now', '+3 days'), date('now', '+10 days'), date('now', '-1 days'), 0, 0),
  (13, 2, 4, 'Спецификация и подбор фурнитуры', 2, 1, 'todo', 12, 0, date('now', '+10 days'), date('now', '+15 days'), date('now', '-1 days'), 0, 0),
  (14, 2, 5, 'Карта раскроя', 4, NULL, 'todo', 16, 0, date('now', '+15 days'), date('now', '+20 days'), date('now', '-1 days'), 0, 0),
  (15, 2, 6, 'Сборочные чертежи', 2, 2, 'todo', 24, 0, date('now', '+15 days'), date('now', '+24 days'), date('now', '-1 days'), 0, 0),
  (16, 2, 7, 'Нормоконтроль', 5, 6, 'todo', 8, 0, date('now', '+24 days'), date('now', '+27 days'), date('now', '-1 days'), 0, 0),
  (17, 2, 8, 'Согласование с заказчиком', 6, 1, 'todo', 6, 0, date('now', '+27 days'), date('now', '+32 days'), date('now', '-1 days'), 0, 0),
  (18, 2, 9, 'Выдача в производство', 4, 5, 'todo', 4, 0, date('now', '+32 days'), date('now', '+36 days'), date('now', '-1 days'), 0, 0);

INSERT INTO task_dependencies (task_id, depends_on_id) VALUES
  (2, 1), (3, 2), (4, 3), (5, 4), (6, 3), (6, 4), (7, 6), (7, 5), (8, 7), (9, 8),
  (11, 10), (12, 11), (13, 12), (14, 13), (15, 12), (15, 13), (16, 15), (16, 14), (17, 16), (18, 17);

INSERT INTO decisions (task_id, text, author_id, made_at) VALUES
  (1, 'Проём 2400×2200 мм принят по замерам заказчика, учтён уклон пола 8 мм', 2, date('now', '-17 days')),
  (2, 'Выбрана компоновка из трёх дверей с центральной секцией под одежду на штанге', 1, date('now', '-10 days'));

INSERT INTO audit_log (task_id, action, details, level, at) VALUES
  (3, 'reschedule', 'Срок сдвинут на 3 дня: ожидание уточнений по фурнитуре', 'WARN', datetime('now', '-6 days')),
  (11, 'returned', 'Эскиз возвращён ведущим конструктором на доработку (1)', 'WARN', datetime('now', '-4 days')),
  (11, 'returned', 'Эскиз возвращён ведущим конструктором на доработку (2)', 'WARN', datetime('now', '-1 days'));
