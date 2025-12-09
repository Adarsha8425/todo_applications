const express = require('express');
const {open} = require('sqlite');
const sqlite3 = require('sqlite3');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const app = express();

app.use(express.json());

const dbPath = path.join(__dirname, 'todoApplication.db');
let db = null;
const initializeDbAndServer = async () => {
    try {
        db = await open({
            filename: dbPath,
            driver: sqlite3.Database
        }); 
        app.listen(3000, () => {
            console.log("Server Running at http://localhost:3000/");
        });
    } catch (e) {
        console.log(`DB Error: ${e.message}`);
        process.exit(1);
    }
};
initializeDbAndServer();

app.get('/todos/', async (request, response) => {
    const {status, priority, search_q = ""} = request.query;
    let getTodosQuery = ""
    if (status !== undefined) {
        getTodosQuery = `SELECT * FROM todo WHERE status = '${status}';`;
    
    }else if (priority !== undefined) {
        getTodosQuery = `SELECT * FROM todo WHERE priority = '${priority}';`;
    } else {
        getTodosQuery = `SELECT * FROM todo WHERE todo LIKE '%${search_q}%';`;
    }
    const todosArray = await db.all(getTodosQuery);
    response.send(todosArray);
});

app.post('/todos/', async (request, response) => {
    const {id, todo, priority, status} = request.body;
    const addTodoQuery = `
    INSERT INTO
      todo (id, todo, priority, status)
    VALUES
      (${id}, '${todo}', '${priority}', '${status}');`;
    await db.run(addTodoQuery);
    response.send("Todo Successfully Added");
});

app.put('/todos/:todoId/', async (request, response) => {
    const {todoId} = request.params;
    const requestBody = request.body;
    let updateColumn = "";
    switch (true) {
        case requestBody.status !== undefined:  
            updateColumn = "Status";
            break;
        case requestBody.priority !== undefined:
            updateColumn = "Priority";
            break;
        case requestBody.todo !== undefined:
            updateColumn = "Todo";
            break;
    }
    const previousTodoQuery = await db.get(`SELECT * FROM todo WHERE id = ${todoId};`);
    const {
        todo = previousTodoQuery.todo,
        priority = previousTodoQuery.priority,
        status = previousTodoQuery.status
    } = request.body;
    const updateTodoQuery = `
    UPDATE todo
    SET
      todo = '${todo}',
      priority = '${priority}',
      status = '${status}'
    WHERE
        id = ${todoId};`;
    await db.run(updateTodoQuery);
    response.send(`${updateColumn} Updated`);
});

app.delete('/todos/:todoId/', async (request, response) => {
    const {todoId} = request.params;
    const deleteTodoQuery = `
    DELETE FROM
    todo
    WHERE
      id = ${todoId};`;
    await db.run(deleteTodoQuery);
    response.send("Todo Deleted");
});

module.exports = app;
