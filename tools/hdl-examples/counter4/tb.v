// Testbench: stimulus block plus an independent checker
`timescale 1ns/1ps
module counter4_tb;
  reg        clk = 0, rst = 0, en = 0;
  wire [3:0] count;
  integer    expected = 0;

  counter4 dut (.clk(clk), .rst(rst), .en(en), .count(count));

  always #5 clk = ~clk;

  initial begin
    rst = 1;
    #20;                     // two clock edges in reset
    rst = 0; en = 1;
    #120;                    // count for 12 cycles
    en = 0;
    #30;                     // hold for 3 cycles
    en = 1;
    #80;                     // 8 more: passes 15 and wraps
    $finish;
  end

  // the checker keeps its own model of the count
  always @(posedge clk)
    if (rst)
      expected = 0;
    else if (en)
      expected = (expected + 1) % 16;

  always @(negedge clk)
    if (count !== expected)
      $display("FAIL: count is %0d, expected %0d",
               count, expected);
endmodule
